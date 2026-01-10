import { useNavigate, useParams } from "react-router-dom";
import { ProductCard } from "./ProductCard";
import { useStoreRouteContext } from "@/hooks/useStoreRouteContext";

interface RelatedProductsProps {
  products: any[];
  store: any;
}

export const RelatedProducts = ({ products, store }: RelatedProductsProps) => {
  const navigate = useNavigate();
  const { slug } = useParams();
  const { buildProductUrl } = useStoreRouteContext();

  // Validate products before rendering
  const validProducts = (products || []).filter(
    (p: any) => p && p.id && typeof p.name === "string"
  );

  if (validProducts.length === 0) return null;

  const handleProductClick = (productId: string) => {
    navigate(buildProductUrl(slug || '', productId));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <section className="mt-8 border-t border-border pt-6">
      <h2 className="text-lg sm:text-xl font-bold mb-4 text-foreground">
        Você também pode gostar
      </h2>

      {/* Responsive grid that works on all screen sizes */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-4 xl:grid-cols-5 gap-2 sm:gap-3 md:gap-4">
        {validProducts.slice(0, 8).map((product: any) => (
          <ProductCard
            key={product.id}
            product={product}
            store={store}
            onProductClick={() => handleProductClick(product.id)}
          />
        ))}
      </div>
    </section>
  );
};
