import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Normaliza o nome da cidade para Title Case (primeira letra maiúscula)
 * Exemplo: "feira de santana" → "Feira De Santana"
 *          "SÃO PAULO" → "São Paulo"
 */
export function normalizeCity(city: string): string {
  return city
    .trim()
    .toLowerCase()
    .split(' ')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

/**
 * Formata valores monetários para o padrão brasileiro (R$ 1.234,56)
 */
export function formatCurrency(value: number): string {
  return value.toLocaleString("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}
