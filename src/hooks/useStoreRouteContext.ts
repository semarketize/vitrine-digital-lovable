export const useStoreRouteContext = () => {
  const buildProductUrl = (storeSlug: string, productId: string) => {
    return `/store/${storeSlug}/product/${productId}`;
  };
  
  const buildStoreUrl = (storeSlug: string) => {
    return `/store/${storeSlug}`;
  };
  
  return { buildProductUrl, buildStoreUrl };
};
