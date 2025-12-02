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

export async function reverseGeocode(lat: number, lng: number): Promise<ReverseGeocodeResult> {
  try {
    const response = await fetch(
      `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lng}&localityLanguage=pt`
    );
    
    if (!response.ok) {
      throw new Error("Falha ao obter localização");
    }
    
    const data = await response.json();
    
    return {
      city: data.city || data.locality || null,
      state: data.principalSubdivision || null,
      neighborhood: data.localityInfo?.administrative?.[3]?.name || data.neighbourhood || null,
      street: data.street || null,
      postalCode: data.postcode || null,
      error: null,
    };
  } catch (error) {
    console.error("Reverse geocode error:", error);
    return {
      city: null,
      state: null,
      neighborhood: null,
      street: null,
      postalCode: null,
      error: "Não foi possível determinar sua localização",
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
