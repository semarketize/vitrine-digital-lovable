/**
 * Sistema de Geração Automática de SKU para Combinações de Variação
 * 
 * Formato do SKU: {PREFIXO}-{PRODUTO_ID}-{COMBINAÇÃO}
 * Exemplo: LOJA-A1B2-P-AZL
 */

import { VariantTypeConfig } from "@/components/admin/VariantTypeCard";

export interface SkuConfig {
  storePrefix?: string;
  productId: string;
  combinations: Record<string, string>; // tipo -> valor
}

export interface SkuCombination {
  sku: string;
  combinationKey: string; // Para lookup: "P|Azul"
  attributes: Record<string, string>; // { "Tamanho": "P", "Cor": "Azul" }
  displayName: string; // "Tamanho: P, Cor: Azul"
  stockQuantity?: number | null;
  priceAdjustment?: number;
}

export interface SkuSettings {
  enable_sku: boolean;
  sku_prefix?: string;
  skus_per_combination: Record<string, string>; // combinationKey -> sku
}

/**
 * Gera abreviação de um valor (máx 3 caracteres, sem acentos)
 * Ex: "Vermelho" -> "VRM", "Preto" -> "PRT", "Tamanho Grande" -> "TGR"
 */
export function abbreviateValue(value: string): string {
  // Remove acentos e caracteres especiais
  const normalized = value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');
  
  if (normalized.length <= 3) {
    return normalized;
  }
  
  // Se tem múltiplas palavras, pega a primeira letra de cada (máx 3)
  const words = value.trim().split(/\s+/);
  if (words.length > 1) {
    return words
      .map(w => w.charAt(0).toUpperCase())
      .join('')
      .replace(/[^A-Z]/g, '')
      .substring(0, 3);
  }
  
  // Para palavra única, tenta pegar consoantes
  const consonants = normalized.replace(/[AEIOU]/g, '');
  if (consonants.length >= 3) {
    return consonants.substring(0, 3);
  }
  
  // Fallback: primeiros 3 caracteres
  return normalized.substring(0, 3);
}

/**
 * Gera prefixo a partir do ID da loja
 */
export function generateStorePrefix(storeId: string): string {
  return storeId.substring(0, 4).toUpperCase();
}

/**
 * Gera um SKU único para uma combinação específica
 */
export function generateSku(config: SkuConfig): string {
  const prefix = config.storePrefix || generateStorePrefix(config.productId);
  const productPart = config.productId.substring(0, 4).toUpperCase();
  
  // Gera parte da combinação: tipo abreviado + valor abreviado
  const combinationParts = Object.entries(config.combinations).map(([type, value]) => {
    const typeAbbr = abbreviateValue(type).substring(0, 2);
    const valueAbbr = abbreviateValue(value);
    return `${typeAbbr}-${valueAbbr}`;
  });
  
  // SKU final
  return [prefix, productPart, ...combinationParts].join('-');
}

/**
 * Gera todas as combinações possíveis de SKU baseado nas variant settings
 * Apenas considera variações regulares (não addons)
 */
export function generateAllSkuCombinations(
  productId: string,
  variantSettings: VariantTypeConfig[],
  storePrefix?: string
): SkuCombination[] {
  // Filtra apenas variações regulares (não addons) com valores
  const regularVariants = variantSettings.filter(
    v => !v.is_addon && v.values.length > 0
  );
  
  if (regularVariants.length === 0) {
    return [];
  }
  
  // Gera todas as combinações usando produto cartesiano
  const combinations = generateCartesianProduct(regularVariants);
  
  return combinations.map(combo => {
    // Gera chave da combinação (para lookup)
    const combinationKey = Object.values(combo).join('|');
    
    // Gera nome de exibição
    const displayName = Object.entries(combo)
      .map(([type, value]) => `${type}: ${value}`)
      .join(', ');
    
    // Calcula estoque e preço da combinação
    let stockQuantity: number | null = null;
    let priceAdjustment = 0;
    
    for (const setting of regularVariants) {
      const selectedValue = combo[setting.name];
      if (selectedValue) {
        // Soma ajuste de preço
        if (setting.prices_per_value?.[selectedValue]) {
          priceAdjustment += setting.prices_per_value[selectedValue];
        }
        
        // Pega estoque (usa o menor valor entre as variações)
        if (setting.track_stock && setting.stock_per_value?.[selectedValue] !== undefined) {
          const valueStock = setting.stock_per_value[selectedValue];
          if (valueStock !== null) {
            if (stockQuantity === null) {
              stockQuantity = valueStock;
            } else {
              stockQuantity = Math.min(stockQuantity, valueStock);
            }
          }
        }
      }
    }
    
    // Gera SKU
    const sku = generateSku({
      storePrefix,
      productId,
      combinations: combo,
    });
    
    return {
      sku,
      combinationKey,
      attributes: combo,
      displayName,
      stockQuantity,
      priceAdjustment,
    };
  });
}

/**
 * Gera produto cartesiano de todas as combinações possíveis
 */
function generateCartesianProduct(
  variants: VariantTypeConfig[]
): Record<string, string>[] {
  if (variants.length === 0) return [];
  
  const result: Record<string, string>[] = [];
  
  function recurse(index: number, current: Record<string, string>) {
    if (index === variants.length) {
      result.push({ ...current });
      return;
    }
    
    const variant = variants[index];
    for (const value of variant.values) {
      current[variant.name] = value;
      recurse(index + 1, current);
    }
  }
  
  recurse(0, {});
  return result;
}

/**
 * Extrai o SKU de uma combinação selecionada
 */
export function getSkuForSelection(
  selectedAttributes: Record<string, string | string[]>,
  skuSettings?: SkuSettings
): string | null {
  if (!skuSettings?.enable_sku || !skuSettings.skus_per_combination) {
    return null;
  }
  
  // Converte seleções para formato de chave
  const keyParts: string[] = [];
  for (const [type, value] of Object.entries(selectedAttributes)) {
    if (typeof value === 'string' && value) {
      keyParts.push(value);
    }
  }
  
  const combinationKey = keyParts.join('|');
  return skuSettings.skus_per_combination[combinationKey] || null;
}

/**
 * Valida se um SKU já existe no conjunto
 */
export function validateSkuUniqueness(
  newSku: string,
  existingSkus: Record<string, string>,
  currentKey?: string
): boolean {
  for (const [key, sku] of Object.entries(existingSkus)) {
    if (key !== currentKey && sku.toUpperCase() === newSku.toUpperCase()) {
      return false; // Duplicata encontrada
    }
  }
  return true;
}

/**
 * Regenera todos os SKUs com um novo prefixo
 */
export function regenerateAllSkus(
  combinations: SkuCombination[],
  productId: string,
  newPrefix?: string
): Record<string, string> {
  const result: Record<string, string> = {};
  
  for (const combo of combinations) {
    const sku = generateSku({
      storePrefix: newPrefix,
      productId,
      combinations: combo.attributes,
    });
    result[combo.combinationKey] = sku;
  }
  
  return result;
}
