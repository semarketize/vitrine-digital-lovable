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
 * Fallback geocoding using ViaCEP + Nominatim
 * Used when AwesomeAPI fails or is rate-limited
 */
async function geocodeCepFallback(cep: string): Promise<GeocodingResult | null> {
  try {
    // Step 1: Get address from ViaCEP
    const viaCepResponse = await fetch(`https://viacep.com.br/ws/${cep}/json/`);
    if (!viaCepResponse.ok) {
      console.warn('[Geocoding Fallback] ViaCEP request failed');
      return null;
    }
    
    const viaCepData = await viaCepResponse.json();
    if (viaCepData.erro) {
      console.warn('[Geocoding Fallback] CEP not found in ViaCEP');
      return null;
    }
    
    // Step 2: Geocode address using Nominatim
    const searchQuery = encodeURIComponent(
      `${viaCepData.logradouro || ''}, ${viaCepData.bairro || ''}, ${viaCepData.localidade}, ${viaCepData.uf}, Brazil`
    );
    
    const nominatimResponse = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&q=${searchQuery}&limit=1&countrycodes=br`,
      {
        headers: {
          'User-Agent': 'VitrineDigital/1.0',
          'Accept': 'application/json',
        },
      }
    );
    
    if (!nominatimResponse.ok) {
      console.warn('[Geocoding Fallback] Nominatim request failed');
      return null;
    }
    
    const nominatimData = await nominatimResponse.json();
    if (!nominatimData.length) {
      console.warn('[Geocoding Fallback] No coordinates from Nominatim');
      return null;
    }
    
    const lat = parseFloat(nominatimData[0].lat);
    const lng = parseFloat(nominatimData[0].lon);
    
    if (isNaN(lat) || isNaN(lng)) {
      return null;
    }
    
    return {
      lat,
      lng,
      city: viaCepData.localidade,
      state: viaCepData.uf,
      neighborhood: viaCepData.bairro,
      street: viaCepData.logradouro,
    };
  } catch (error) {
    console.error('[Geocoding Fallback] Error:', error);
    return null;
  }
}

/**
 * Geocode a Brazilian CEP using AwesomeAPI with fallback to ViaCEP + Nominatim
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
  
  // Try AwesomeAPI first
  try {
    const response = await fetch(`https://cep.awesomeapi.com.br/json/${normalizedCep}`, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
      },
    });
    
    if (response.ok) {
      const data: AwesomeApiResponse = await response.json();
      const lat = parseFloat(data.lat);
      const lng = parseFloat(data.lng);
      
      if (!isNaN(lat) && !isNaN(lng)) {
        const result: GeocodingResult = {
          lat,
          lng,
          city: data.city,
          state: data.state,
          neighborhood: data.district,
          street: data.address,
        };
        
        setCachedGeocode(normalizedCep, result);
        return result;
      }
    }
    
    // If 429 (rate limited) or other error, try fallback
    if (response.status === 429) {
      console.warn('[Geocoding] AwesomeAPI rate limited, trying fallback...');
    }
  } catch (error) {
    console.warn('[Geocoding] AwesomeAPI error, trying fallback...', error);
  }
  
  // Fallback to ViaCEP + Nominatim
  const fallbackResult = await geocodeCepFallback(normalizedCep);
  if (fallbackResult) {
    setCachedGeocode(normalizedCep, fallbackResult);
    return fallbackResult;
  }
  
  console.error('[Geocoding] All providers failed for CEP:', normalizedCep);
  return null;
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
