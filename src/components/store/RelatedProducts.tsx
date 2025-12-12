import { useNavigate, useParams } from "react-router-dom";
import { ProductCard } from "./ProductCard";

interface RelatedProductsProps {
  products: any[];
  store: any;
}

export const RelatedProducts = ({ products, store }: RelatedProductsProps) => {
  const navigate = useNavigate();
  const { slug } = useParams();

  if (!products || products.length === 0) return null;

  const handleProductClick = (productId: string) => {
    navigate(`/store/${slug}/product/${productId}`);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <section className="mt-12 border-t border-border pt-8">
      <h2 className="text-2xl font-bold mb-6 text-foreground">
        Você também pode gostar
      </h2>

      {/* Mobile: Scroll horizontal */}
      <div className="flex gap-4 overflow-x-auto pb-4 lg:hidden -mx-3 px-3">
        {products.map((product) => (
          <div key={product.id} className="min-w-[200px] flex-shrink-0">
            <ProductCard
              product={product}
              store={store}
              onProductClick={() => handleProductClick(product.id)}
            />
          </div>
        ))}
      </div>

      {/* Desktop: Grid */}
      <div className="hidden lg:grid grid-cols-4 gap-4">
        {products.slice(0, 8).map((product) => (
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
