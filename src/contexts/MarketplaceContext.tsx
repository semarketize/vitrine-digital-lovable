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
}

const MarketplaceContext = createContext<MarketplaceContextType | undefined>(undefined);

const STORAGE_KEY = "marketplace_selected_city";

export function MarketplaceProvider({ children }: { children: ReactNode }) {
  const [selectedCity, setSelectedCityState] = useState<string | null>(null);
  const [selectedCitySlug, setSelectedCitySlug] = useState<string | null>(null);
  const navigate = useNavigate();
  const { zipCode: userZipCode, setZipCode: setUserZipCode, isLoading: isZipCodeLoading } = useUserZipCode();

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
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
  }, []);

  // Updates city state AND navigates to city page
  const setSelectedCity = (city: string, slug: string) => {
    setSelectedCityState(city);
    setSelectedCitySlug(slug);
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ city, slug }));
    navigate(`/${slug}`);
  };

  // Updates city state WITHOUT navigating (for use in subpages like category)
  const updateSelectedCity = (city: string, slug: string) => {
    setSelectedCityState(city);
    setSelectedCitySlug(slug);
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ city, slug }));
  };

  const clearSelectedCity = () => {
    setSelectedCityState(null);
    setSelectedCitySlug(null);
    localStorage.removeItem(STORAGE_KEY);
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
