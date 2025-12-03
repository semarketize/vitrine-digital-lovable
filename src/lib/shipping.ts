import { supabase } from "@/integrations/supabase/client";

export interface ShippingResult {
  success: boolean;
  fee: number;
  freeShipping: boolean;
  method: 'free' | 'city' | 'zone' | 'default' | 'pickup';
  message: string;
  error?: string;
}

export interface CityData {
  city: string;
  state: string;
  neighborhood: string;
  street: string;
  complement: string;
}

export function isValidZipCode(zipCode: string): boolean {
  const cleaned = zipCode.replace(/\D/g, '');
  return cleaned.length === 8;
}

export async function getCityFromZipCode(zipCode: string): Promise<CityData | null> {
  try {
    const cleaned = zipCode.replace(/\D/g, '');
    console.log('[CEP Lookup] Buscando CEP:', cleaned);
    
    // Add cache-busting and explicit headers to bypass SW issues
    const response = await fetch(`https://viacep.com.br/ws/${cleaned}/json/`, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
      },
      cache: 'no-store', // Bypass any caching
    });
    
    console.log('[CEP Lookup] Response status:', response.status);
    
    if (!response.ok) {
      console.error('[CEP Lookup] Erro na resposta:', response.status);
      return null;
    }
    
    const data = await response.json();
    console.log('[CEP Lookup] Dados recebidos:', data);
    
    if (data.erro) {
      console.log('[CEP Lookup] CEP não encontrado');
      return null;
    }
    
    const result = {
      city: data.localidade,
      state: data.uf,
      neighborhood: data.bairro || '',
      street: data.logradouro || '',
      complement: data.complemento || '',
    };
    
    console.log('[CEP Lookup] Resultado:', result);
    return result;
  } catch (error) {
    console.error('[CEP Lookup] Erro:', error);
    return null;
  }
}

async function calculateByCity(storeId: string, city: string): Promise<number | null> {
  const { data, error } = await supabase
    .from('city_delivery_fees')
    .select('price')
    .eq('store_id', storeId)
    .ilike('city_name', city)
    .maybeSingle();
  
  if (error || !data) return null;
  return Number(data.price);
}

async function calculateByZone(storeId: string, distance: number): Promise<number | null> {
  const { data, error } = await supabase
    .from('delivery_zones')
    .select('price')
    .eq('store_id', storeId)
    .lte('km_start', distance)
    .gte('km_end', distance)
    .maybeSingle();
  
  if (error || !data) return null;
  return Number(data.price);
}

export async function calculateShipping(
  storeId: string,
  zipCode: string,
  subtotal: number
): Promise<ShippingResult> {
  try {
    // Validar formato do CEP
    if (!isValidZipCode(zipCode)) {
      return {
        success: false,
        fee: 0,
        freeShipping: false,
        method: 'default',
        message: 'CEP inválido. Use o formato 00000-000.',
        error: 'invalid_zipcode',
      };
    }

    // Buscar configurações da loja
    const { data: store, error: storeError } = await supabase
      .from('stores')
      .select('free_shipping_threshold, default_shipping_fee, shipping_calculation_method')
      .eq('id', storeId)
      .maybeSingle();

    if (storeError || !store) {
      return {
        success: false,
        fee: 0,
        freeShipping: false,
        method: 'default',
        message: 'Erro ao carregar configurações de frete.',
        error: 'store_not_found',
      };
    }

    // Verificar frete grátis
    if (store.free_shipping_threshold && subtotal >= store.free_shipping_threshold) {
      return {
        success: true,
        fee: 0,
        freeShipping: true,
        method: 'free',
        message: `🎉 Frete grátis! Compra acima de R$ ${store.free_shipping_threshold.toFixed(2)}`,
      };
    }

    // Buscar cidade pelo CEP
    const cityData = await getCityFromZipCode(zipCode);
    
    if (!cityData) {
      return {
        success: false,
        fee: 0,
        freeShipping: false,
        method: 'default',
        message: 'CEP não encontrado. Verifique se digitou corretamente.',
        error: 'cep_not_found',
      };
    }

    let shippingFee: number | null = null;
    let method: 'city' | 'zone' | 'default' = 'default';

    // Tentar calcular baseado na configuração da loja
    if (store.shipping_calculation_method === 'cities' || store.shipping_calculation_method === 'both') {
      shippingFee = await calculateByCity(storeId, cityData.city);
      if (shippingFee !== null) {
        method = 'city';
      }
    }

    // Se não encontrou por cidade e método permite zonas, tentar por zona
    if (shippingFee === null && (store.shipping_calculation_method === 'zones' || store.shipping_calculation_method === 'both')) {
      // Por enquanto usar distância padrão de 10km
      // TODO: Implementar cálculo real de distância via Google Maps API
      const defaultDistance = 10;
      shippingFee = await calculateByZone(storeId, defaultDistance);
      if (shippingFee !== null) {
        method = 'zone';
      }
    }

    // Se não encontrou frete específico, usar padrão
    if (shippingFee === null) {
      shippingFee = Number(store.default_shipping_fee) || 0;
      method = 'default';
    }

    // Verificar se ainda qualifica para frete grátis
    if (shippingFee === 0) {
      return {
        success: true,
        fee: 0,
        freeShipping: true,
        method: 'free',
        message: '🎉 Frete grátis para sua região!',
      };
    }

    const methodMessages = {
      city: `Entrega para ${cityData.city}/${cityData.state}`,
      zone: 'Entrega calculada por distância',
      default: 'Frete padrão aplicado',
    };

    return {
      success: true,
      fee: shippingFee,
      freeShipping: false,
      method,
      message: methodMessages[method],
    };
  } catch (error) {
    console.error('Error calculating shipping:', error);
    return {
      success: false,
      fee: 0,
      freeShipping: false,
      method: 'default',
      message: 'Erro ao calcular frete. Tente novamente.',
      error: 'calculation_error',
    };
  }
}

export function formatZipCode(value: string): string {
  const cleaned = value.replace(/\D/g, '');
  if (cleaned.length <= 5) {
    return cleaned;
  }
  return `${cleaned.slice(0, 5)}-${cleaned.slice(5, 8)}`;
}
