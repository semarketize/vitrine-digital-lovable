import { supabase } from "@/integrations/supabase/client";
import { z } from 'zod';

export interface ShippingResult {
  success: boolean;
  fee: number;
  freeShipping: boolean;
  method: 'free' | 'city' | 'zone' | 'default' | 'pickup';
  message: string;
  error?: string;
  notConfigured?: boolean;
}

export interface CityData {
  city: string;
  state: string;
  neighborhood: string;
  street: string;
  complement: string;
}

// Zod schema for ViaCEP API response validation
const viaCepResponseSchema = z.object({
  cep: z.string().optional(),
  logradouro: z.string().max(300).optional().default(''),
  complemento: z.string().max(200).optional().default(''),
  bairro: z.string().max(200).optional().default(''),
  localidade: z.string().max(200),
  uf: z.string().length(2),
  erro: z.boolean().optional(),
}).passthrough();

// Fetch with timeout utility
async function fetchWithTimeout(url: string, options: RequestInit = {}, timeoutMs: number = 10000): Promise<Response> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
  
  try {
    const response = await fetch(url, { 
      ...options,
      signal: controller.signal,
    });
    return response;
  } finally {
    clearTimeout(timeoutId);
  }
}

// Sanitize string from external API - remove potential XSS vectors
function sanitizeApiString(value: string | null | undefined): string {
  if (!value || typeof value !== 'string') return '';
  // Remove HTML tags and limit length
  return value.replace(/<[^>]*>/g, '').trim().slice(0, 200);
}

export function isValidZipCode(zipCode: string): boolean {
  const cleaned = zipCode.replace(/\D/g, '');
  return cleaned.length === 8;
}

export interface CepLookupResult {
  data: CityData | null;
  error?: 'invalid_format' | 'not_found' | 'network_error';
}

async function fetchCep(cleaned: string): Promise<Response> {
  return fetchWithTimeout(
    `https://viacep.com.br/ws/${cleaned}/json/`,
    {
      method: 'GET',
      headers: { 'Accept': 'application/json' },
    },
    10000
  );
}

export async function getCityFromZipCode(zipCode: string): Promise<CityData | null> {
  const result = await getCityFromZipCodeDetailed(zipCode);
  return result.data;
}

export async function getCityFromZipCodeDetailed(zipCode: string): Promise<CepLookupResult> {
  const cleaned = zipCode.replace(/\D/g, '');

  if (!/^\d{8}$/.test(cleaned)) {
    return { data: null, error: 'invalid_format' };
  }

  let response: Response;
  try {
    response = await fetchCep(cleaned);
  } catch (error) {
    // Retry once after 500ms on network/timeout errors
    console.warn('[CEP Lookup] Primeira tentativa falhou, tentando novamente...');
    await new Promise(r => setTimeout(r, 500));
    try {
      response = await fetchCep(cleaned);
    } catch {
      console.error('[CEP Lookup] Retry também falhou');
      return { data: null, error: 'network_error' };
    }
  }

  if (!response.ok) {
    console.error('[CEP Lookup] Erro na resposta:', response.status);
    return { data: null, error: 'network_error' };
  }

  const rawData = await response.json();

  if (rawData.erro) {
    return { data: null, error: 'not_found' };
  }

  const parseResult = viaCepResponseSchema.safeParse(rawData);
  if (!parseResult.success) {
    console.warn('[CEP Lookup] Resposta inválida:', parseResult.error);
    return { data: null, error: 'network_error' };
  }

  const data = parseResult.data;

  return {
    data: {
      city: sanitizeApiString(data.localidade),
      state: sanitizeApiString(data.uf),
      neighborhood: sanitizeApiString(data.bairro),
      street: sanitizeApiString(data.logradouro),
      complement: sanitizeApiString(data.complemento),
    },
  };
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

export interface CartItemForShipping {
  has_free_shipping?: boolean;
  current_price: number;
  quantity: number;
}

export async function calculateShipping(
  storeId: string,
  zipCode: string,
  subtotal: number,
  cartItems?: CartItemForShipping[]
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

    // Verificar se TODOS os itens do carrinho têm frete grátis individual
    if (cartItems && cartItems.length > 0) {
      const allItemsHaveFreeShipping = cartItems.every(item => item.has_free_shipping === true);
      if (allItemsHaveFreeShipping) {
        return {
          success: true,
          fee: 0,
          freeShipping: true,
          method: 'free',
          message: '🎉 Frete grátis! Todos os produtos têm frete grátis.',
        };
      }
    }

    // Verificar frete grátis por threshold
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

    // Verificar se a loja tem alguma configuração de frete
    const { count: citiesCount } = await supabase
      .from('city_delivery_fees')
      .select('*', { count: 'exact', head: true })
      .eq('store_id', storeId);

    const { count: zonesCount } = await supabase
      .from('delivery_zones')
      .select('*', { count: 'exact', head: true })
      .eq('store_id', storeId);

    const hasCitiesConfigured = citiesCount !== null && citiesCount > 0;
    const hasZonesConfigured = zonesCount !== null && zonesCount > 0;
    
    // Verificar se default_shipping_fee foi configurado EXPLICITAMENTE (valor > 0)
    // Valor 0 é o default do banco, então só consideramos como "configurado" se:
    // 1. O valor é > 0 (lojista definiu um valor explícito)
    // 2. OU a loja tem outras configurações (zonas/cidades) e o default é 0 (frete grátis intencional)
    const hasExplicitDefaultFee = store.default_shipping_fee !== null && 
                                   store.default_shipping_fee !== undefined && 
                                   Number(store.default_shipping_fee) > 0;
    
    const hasAnyShippingConfig = hasExplicitDefaultFee || hasCitiesConfigured || hasZonesConfigured;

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

    // Se não encontrou frete específico
    if (shippingFee === null) {
      // Verificar se tem default_shipping_fee > 0 configurado explicitamente
      if (hasExplicitDefaultFee) {
        shippingFee = Number(store.default_shipping_fee);
        method = 'default';
      } else if (hasCitiesConfigured || hasZonesConfigured) {
        // Loja tem zonas/cidades configuradas mas o CEP não foi encontrado nelas
        // Verificar se existe um default_shipping_fee >= 0 que pode ser usado como fallback
        const defaultFee = store.default_shipping_fee;
        const hasDefaultAsFallback = defaultFee !== null && defaultFee !== undefined;
        
        if (hasDefaultAsFallback && Number(defaultFee) > 0) {
          // Usar default como fallback para regiões não mapeadas
          shippingFee = Number(defaultFee);
          method = 'default';
        } else {
          // Sem fallback configurado - não entrega nessa região
          return {
            success: true,
            fee: 0,
            freeShipping: false,
            method: 'default',
            message: 'Não entregamos nessa região. Entre em contato com a loja.',
            notConfigured: true,
          };
        }
      } else {
        // Loja não configurou NADA sobre frete - retornar "A combinar"
        return {
          success: true,
          fee: 0,
          freeShipping: false,
          method: 'default',
          message: 'Frete a combinar com a loja.',
          notConfigured: true,
        };
      }
    }

    // Se shippingFee ainda é null aqui, significa que não encontrou na cidade/zona mas tem config
    if (shippingFee === null) {
      return {
        success: true,
        fee: 0,
        freeShipping: false,
        method: 'default',
        message: 'Não entregamos nessa região. Entre em contato com a loja.',
        notConfigured: true,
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
