// Geocoding service using AwesomeAPI CEP
// Free API that returns latitude/longitude for Brazilian CEPs

interface GeocodingResult {
  lat: number;
  lng: number;
  city?: string;
  state?: string;
  neighborhood?: string;
  street?: string;
}

interface AwesomeApiResponse {
  cep: string;
  address_type: string;
  address_name: string;
  address: string;
  state: string;
  district: string;
  lat: string;
  lng: string;
  city: string;
  city_ibge: string;
  ddd: string;
}

const CACHE_KEY_PREFIX = 'geocode_cep_';
const CACHE_DURATION_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

interface CachedGeocode {
  data: GeocodingResult;
  timestamp: number;
}

/**
 * Get cached geocoding result from localStorage
 */
function getCachedGeocode(cep: string): GeocodingResult | null {
  try {
    const cached = localStorage.getItem(`${CACHE_KEY_PREFIX}${cep}`);
    if (!cached) return null;
    
    const parsed: CachedGeocode = JSON.parse(cached);
    const now = Date.now();
    
    // Check if cache is still valid
    if (now - parsed.timestamp > CACHE_DURATION_MS) {
      localStorage.removeItem(`${CACHE_KEY_PREFIX}${cep}`);
      return null;
    }
    
    return parsed.data;
  } catch {
    return null;
  }
}

/**
 * Save geocoding result to localStorage cache
 */
function setCachedGeocode(cep: string, data: GeocodingResult): void {
  try {
    const cacheEntry: CachedGeocode = {
      data,
      timestamp: Date.now(),
    };
    localStorage.setItem(`${CACHE_KEY_PREFIX}${cep}`, JSON.stringify(cacheEntry));
  } catch {
    // Ignore localStorage errors (quota exceeded, etc.)
  }
}

/**
 * Normalize CEP to 8 digits without formatting
 */
export function normalizeCep(cep: string): string {
  return cep.replace(/\D/g, '').slice(0, 8);
}

/**
 * Validate if CEP has correct format (8 digits)
 */
export function isValidCep(cep: string): boolean {
  const normalized = normalizeCep(cep);
  return normalized.length === 8;
}

/**
 * Geocode a Brazilian CEP using AwesomeAPI
 * Returns lat/lng coordinates or null if not found
 * 
 * @param cep - Brazilian postal code (CEP)
 * @returns GeocodingResult with coordinates or null
 */
export async function geocodeCep(cep: string): Promise<GeocodingResult | null> {
  const normalizedCep = normalizeCep(cep);
  
  if (!isValidCep(normalizedCep)) {
    console.warn('[Geocoding] Invalid CEP format:', cep);
    return null;
  }
  
  // Check cache first
  const cached = getCachedGeocode(normalizedCep);
  if (cached) {
    return cached;
  }
  
  try {
    const response = await fetch(`https://cep.awesomeapi.com.br/json/${normalizedCep}`, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
      },
    });
    
    if (!response.ok) {
      if (response.status === 404) {
        console.warn('[Geocoding] CEP not found:', normalizedCep);
        return null;
      }
      throw new Error(`HTTP ${response.status}`);
    }
    
    const data: AwesomeApiResponse = await response.json();
    
    // AwesomeAPI returns lat/lng as strings
    const lat = parseFloat(data.lat);
    const lng = parseFloat(data.lng);
    
    if (isNaN(lat) || isNaN(lng)) {
      console.warn('[Geocoding] Invalid coordinates for CEP:', normalizedCep);
      return null;
    }
    
    const result: GeocodingResult = {
      lat,
      lng,
      city: data.city,
      state: data.state,
      neighborhood: data.district,
      street: data.address,
    };
    
    // Cache the result
    setCachedGeocode(normalizedCep, result);
    
    return result;
  } catch (error) {
    console.error('[Geocoding] Error geocoding CEP:', normalizedCep, error);
    return null;
  }
}

/**
 * Calculate distance between two points using Haversine formula
 * This is a client-side fallback; prefer using the database function
 * 
 * @param lat1 - Latitude of point 1
 * @param lng1 - Longitude of point 1
 * @param lat2 - Latitude of point 2
 * @param lng2 - Longitude of point 2
 * @returns Distance in kilometers
 */
export function calculateDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371; // Earth's radius in km
  
  const dLat = toRadians(lat2 - lat1);
  const dLng = toRadians(lng2 - lng1);
  
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
  
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  
  return Math.round(R * c * 100) / 100; // Round to 2 decimal places
}

function toRadians(degrees: number): number {
  return degrees * (Math.PI / 180);
}
