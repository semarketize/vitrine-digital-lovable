import { useState, useEffect, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { geocodeCep, calculateDistanceKm, isValidCep, normalizeCep } from "@/lib/geocodingService";

export interface NearbyStore {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  logo_url: string | null;
  business_segment: string | null;
  city: string | null;
  latitude: number;
  longitude: number;
  distance_km: number;
  store_rating_average: number | null;
  store_rating_count: number | null;
}

interface UseNearbyStoresOptions {
  radiusKm?: number;
  maxResults?: number;
  cityName?: string;
  enabled?: boolean;
}

interface UseNearbyStoresReturn {
  stores: NearbyStore[];
  isLoading: boolean;
  isGeocodingUser: boolean;
  userCoordinates: { lat: number; lng: number } | null;
  error: string | null;
}

/**
 * Hook to fetch stores near a user's location based on their CEP
 * 
 * @param userZipCode - User's ZIP code (CEP)
 * @param options - Configuration options
 * @returns Nearby stores sorted by distance
 */
export function useNearbyStores(
  userZipCode: string | null,
  options: UseNearbyStoresOptions = {}
): UseNearbyStoresReturn {
  const {
    radiusKm = 3,
    maxResults = 10,
    cityName,
    enabled = true,
  } = options;
  
  const [userCoordinates, setUserCoordinates] = useState<{ lat: number; lng: number } | null>(null);
  const [isGeocodingUser, setIsGeocodingUser] = useState(false);
  const [geocodeError, setGeocodeError] = useState<string | null>(null);
  
  // Geocode user's CEP to get coordinates
  useEffect(() => {
    async function geocodeUser() {
      if (!userZipCode || !isValidCep(userZipCode)) {
        setUserCoordinates(null);
        setGeocodeError(null);
        return;
      }
      
      setIsGeocodingUser(true);
      setGeocodeError(null);
      
      try {
        const result = await geocodeCep(userZipCode);
        if (result) {
          setUserCoordinates({ lat: result.lat, lng: result.lng });
        } else {
          setGeocodeError("Não foi possível encontrar sua localização");
          setUserCoordinates(null);
        }
      } catch (error) {
        console.error("[useNearbyStores] Error geocoding user CEP:", error);
        setGeocodeError("Erro ao buscar localização");
        setUserCoordinates(null);
      } finally {
        setIsGeocodingUser(false);
      }
    }
    
    geocodeUser();
  }, [userZipCode]);
  
  // Fetch stores with coordinates from database
  const { data: storesWithCoords, isLoading: isLoadingStores } = useQuery({
    queryKey: ["stores-with-coordinates", cityName],
    queryFn: async () => {
      let query = supabase
        .from("stores")
        .select(`
          id, slug, name, description, logo_url, business_segment, city,
          latitude, longitude, store_rating_average, store_rating_count,
          marketplace_store_profiles!inner(is_published)
        `)
        .eq("marketplace_store_profiles.is_published", true)
        .eq("is_blocked", false)
        .not("latitude", "is", null)
        .not("longitude", "is", null);
      
      // Optionally filter by city
      if (cityName) {
        query = query.eq("city", cityName);
      }
      
      const { data, error } = await query.limit(100); // Get up to 100 stores to filter locally
      
      if (error) {
        console.error("[useNearbyStores] Error fetching stores:", error);
        return [];
      }
      
      return data || [];
    },
    enabled: enabled && !!userCoordinates,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
  
  // Calculate distances and filter by radius
  const nearbyStores = useMemo((): NearbyStore[] => {
    if (!userCoordinates || !storesWithCoords?.length) {
      return [];
    }
    
    const { lat: userLat, lng: userLng } = userCoordinates;
    
    // Calculate distance for each store and filter by radius
    const storesWithDistance = storesWithCoords
      .map((store) => {
        const distance = calculateDistanceKm(
          userLat,
          userLng,
          Number(store.latitude),
          Number(store.longitude)
        );
        
        return {
          id: store.id,
          slug: store.slug,
          name: store.name,
          description: store.description,
          logo_url: store.logo_url,
          business_segment: store.business_segment,
          city: store.city,
          latitude: Number(store.latitude),
          longitude: Number(store.longitude),
          distance_km: distance,
          store_rating_average: store.store_rating_average,
          store_rating_count: store.store_rating_count,
        };
      })
      .filter((store) => store.distance_km <= radiusKm)
      .sort((a, b) => a.distance_km - b.distance_km)
      .slice(0, maxResults);
    
    return storesWithDistance;
  }, [userCoordinates, storesWithCoords, radiusKm, maxResults]);
  
  return {
    stores: nearbyStores,
    isLoading: isGeocodingUser || isLoadingStores,
    isGeocodingUser,
    userCoordinates,
    error: geocodeError,
  };
}
