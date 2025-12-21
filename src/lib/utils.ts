import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Gera slug de cidade normalizado (remove acentos, espaços → hífens, lowercase)
 * Deve corresponder exatamente à função generate_city_slug() do banco de dados
 * Exemplo: "Feira de Santana" → "feira-de-santana"
 *          "São Paulo" → "sao-paulo"
 */
export function generateCitySlug(cityName: string): string {
  return cityName
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // Remove acentos
    .replace(/\s+/g, '-')            // Espaços → hífens
    .replace(/[^a-z0-9-]/g, '')      // Remove caracteres especiais
    .replace(/-+/g, '-')             // Múltiplos hífens → um
    .replace(/^-|-$/g, '');          // Remove hífens das pontas
}

/**
 * Formata valores monetários para o padrão brasileiro (R$ 1.234,56)
 */
export function formatCurrency(value: number): string {
  return value.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}
