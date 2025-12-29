import { useLocation, useParams } from "react-router-dom";

export const useStoreRouteContext = () => {
  const location = useLocation();
  const { city } = useParams<{ city?: string }>();
  
  // Se temos :city no path e não é uma rota /store/, estamos no marketplace
  const isMarketplace = !!city && !location.pathname.startsWith('/store/');
  
  const buildProductUrl = (slug: string, productId: string) => {
    if (isMarketplace && city) {
      return `/${city}/store/${slug}/product/${productId}`;
    }
    return `/store/${slug}/product/${productId}`;
  };
  
  const buildStoreUrl = (slug: string) => {
    if (isMarketplace && city) {
      return `/${city}/${slug}`;
    }
    return `/store/${slug}`;
  };
  
  return { isMarketplace, city, buildProductUrl, buildStoreUrl };
};
