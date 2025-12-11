import { z } from 'zod';

export interface ReverseGeocodeResult {
  city: string | null;
  state: string | null;
  neighborhood: string | null;
  street: string | null;
  postalCode: string | null;
  error: string | null;
}

interface City {
  id: string;
  name: string;
  slug: string;
  stores_count: number;
}

// Zod schema for BigDataCloud API response validation
const bigDataCloudResponseSchema = z.object({
  city: z.string().max(200).optional().nullable(),
  locality: z.string().max(200).optional().nullable(),
  principalSubdivision: z.string().max(200).optional().nullable(),
  neighbourhood: z.string().max(200).optional().nullable(),
  street: z.string().max(300).optional().nullable(),
  postcode: z.string().max(20).optional().nullable(),
  localityInfo: z.object({
    administrative: z.array(z.object({
      name: z.string().max(200).optional(),
    })).optional(),
  }).optional(),
}).passthrough();

// Fetch with timeout utility
async function fetchWithTimeout(url: string, timeoutMs: number = 10000): Promise<Response> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
  
  try {
    const response = await fetch(url, { 
      signal: controller.signal,
      headers: { 'Accept': 'application/json' },
    });
    return response;
  } finally {
    clearTimeout(timeoutId);
  }
}

// Sanitize string from external API - remove potential XSS vectors
function sanitizeApiString(value: string | null | undefined): string | null {
  if (!value || typeof value !== 'string') return null;
  // Remove HTML tags and limit length
  return value.replace(/<[^>]*>/g, '').trim().slice(0, 200) || null;
}

export async function reverseGeocode(lat: number, lng: number): Promise<ReverseGeocodeResult> {
  try {
    // Validate input coordinates
    if (typeof lat !== 'number' || typeof lng !== 'number' || 
        isNaN(lat) || isNaN(lng) ||
        lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      throw new Error("Coordenadas inválidas");
    }

    const response = await fetchWithTimeout(
      `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lng}&localityLanguage=pt`,
      10000 // 10 second timeout
    );
    
    if (!response.ok) {
      throw new Error("Falha ao obter localização");
    }
    
    const rawData = await response.json();
    
    // Validate response structure
    const parseResult = bigDataCloudResponseSchema.safeParse(rawData);
    if (!parseResult.success) {
      console.warn("Invalid API response structure:", parseResult.error);
      throw new Error("Resposta inválida do serviço de localização");
    }
    
    const data = parseResult.data;
    
    return {
      city: sanitizeApiString(data.city || data.locality),
      state: sanitizeApiString(data.principalSubdivision),
      neighborhood: sanitizeApiString(data.localityInfo?.administrative?.[3]?.name || data.neighbourhood),
      street: sanitizeApiString(data.street),
      postalCode: sanitizeApiString(data.postcode),
      error: null,
    };
  } catch (error) {
    console.error("Reverse geocode error:", error);
    const message = error instanceof Error && error.name === 'AbortError' 
      ? "Tempo esgotado ao obter localização"
      : "Não foi possível determinar sua localização";
    return {
      city: null,
      state: null,
      neighborhood: null,
      street: null,
      postalCode: null,
      error: message,
    };
  }
}

export function matchCityWithMarketplace(
  cityName: string,
  cities: City[]
): City | null {
  if (!cityName || !cities.length) return null;
  
  const normalizedSearch = cityName
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
  
  // Try exact match first
  const exactMatch = cities.find((city) => {
    const normalizedCity = city.name
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
    return normalizedCity === normalizedSearch;
  });
  
  if (exactMatch) return exactMatch;
  
  // Try partial match
  const partialMatch = cities.find((city) => {
    const normalizedCity = city.name
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
    return (
      normalizedCity.includes(normalizedSearch) ||
      normalizedSearch.includes(normalizedCity)
    );
  });
  
  return partialMatch || null;
}

export function getCurrentPosition(): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error("Geolocalização não suportada pelo navegador"));
      return;
    }
    
    navigator.geolocation.getCurrentPosition(
      (position) => resolve(position),
      (error) => {
        switch (error.code) {
          case error.PERMISSION_DENIED:
            reject(new Error("Permissão de localização negada"));
            break;
          case error.POSITION_UNAVAILABLE:
            reject(new Error("Localização indisponível"));
            break;
          case error.TIMEOUT:
            reject(new Error("Tempo esgotado ao obter localização"));
            break;
          default:
            reject(new Error("Erro ao obter localização"));
        }
      },
      {
        enableHighAccuracy: false,
        timeout: 10000,
        maximumAge: 300000, // 5 minutes cache
      }
    );
  });
}
