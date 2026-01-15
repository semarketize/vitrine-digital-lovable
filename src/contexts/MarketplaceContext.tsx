import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { useUserZipCode } from "@/hooks/useUserZipCode";

interface MarketplaceContextType {
  selectedCity: string | null;
  selectedCitySlug: string | null;
  setSelectedCity: (city: string, slug: string) => void;
  updateSelectedCity: (city: string, slug: string) => void;
  clearSelectedCity: () => void;
  userZipCode: string | null;
  setUserZipCode: (zipCode: string) => Promise<void>;
  isZipCodeLoading: boolean;
  hasUserSetLocation: boolean; // Flag to track if user actively set location
}

const MarketplaceContext = createContext<MarketplaceContextType | undefined>(undefined);

const STORAGE_KEY = "marketplace_selected_city";
const LOCATION_SET_KEY = "marketplace_location_set";

export function MarketplaceProvider({ children }: { children: ReactNode }) {
  const [selectedCity, setSelectedCityState] = useState<string | null>(null);
  const [selectedCitySlug, setSelectedCitySlug] = useState<string | null>(null);
  const [hasUserSetLocation, setHasUserSetLocation] = useState<boolean>(false);
  const navigate = useNavigate();
  const { zipCode: userZipCode, setZipCode: setUserZipCode, isLoading: isZipCodeLoading } = useUserZipCode();

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    const locationSet = localStorage.getItem(LOCATION_SET_KEY);
    
    if (stored) {
      try {
        const { city, slug } = JSON.parse(stored);
        setSelectedCityState(city);
        setSelectedCitySlug(slug);
      } catch (error) {
        console.error("Error parsing stored city:", error);
        localStorage.removeItem(STORAGE_KEY);
      }
    }
    
    // Restore the location set flag
    if (locationSet === "true") {
      setHasUserSetLocation(true);
    }
  }, []);

  // Updates city state AND navigates to city page (user actively selecting)
  const setSelectedCity = (city: string, slug: string) => {
    setSelectedCityState(city);
    setSelectedCitySlug(slug);
    setHasUserSetLocation(true);
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ city, slug }));
    localStorage.setItem(LOCATION_SET_KEY, "true");
    navigate(`/${slug}`);
  };

  // Updates city state WITHOUT navigating (for URL-based access)
  const updateSelectedCity = (city: string, slug: string) => {
    setSelectedCityState(city);
    setSelectedCitySlug(slug);
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ city, slug }));
    // Note: Does NOT set hasUserSetLocation - this is for passive URL access
  };

  const clearSelectedCity = () => {
    setSelectedCityState(null);
    setSelectedCitySlug(null);
    setHasUserSetLocation(false);
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(LOCATION_SET_KEY);
    navigate("/");
  };

  return (
    <MarketplaceContext.Provider
      value={{ 
        selectedCity, 
        selectedCitySlug, 
        setSelectedCity,
        updateSelectedCity,
        clearSelectedCity,
        userZipCode,
        setUserZipCode,
        isZipCodeLoading,
        hasUserSetLocation,
      }}
    >
      {children}
    </MarketplaceContext.Provider>
  );
}

export function useMarketplace() {
  const context = useContext(MarketplaceContext);
  if (context === undefined) {
    throw new Error("useMarketplace must be used within a MarketplaceProvider");
  }
  return context;
}
