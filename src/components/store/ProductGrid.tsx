import { ProductCard } from "./ProductCard";
import { ProductCardErrorBoundary } from "./ProductCardErrorBoundary";
import { StaggeredList } from "@/components/shared/StaggeredList";

interface ProductGridProps {
  products: any[];
  store: any;
  showTitle?: boolean;
  onProductClick: (product: any) => void;
}

const ProductGrid = ({
  products,
  store,
  showTitle = false,
  onProductClick,
}: ProductGridProps) => {
  if (!Array.isArray(products) || products.length === 0) return null;

  return (
    <section>
      {showTitle && (
        <div className="mb-4 sm:mb-6 lg:mb-8">
          <h2 className="text-lg sm:text-xl lg:text-3xl font-bold text-foreground">
            Veja nossos outros Produtos
          </h2>
          <p className="text-xs sm:text-sm lg:text-base text-muted-foreground mt-1">
            Explore toda nossa coleção
          </p>
        </div>
      )}

      <StaggeredList className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 lg:gap-6">
        {products.map((product) => (
          <div key={product.id} className="h-full">
            <ProductCardErrorBoundary productId={product.id}>
              <ProductCard
                product={product}
                store={store}
                onProductClick={onProductClick}
              />
            </ProductCardErrorBoundary>
          </div>
        ))}
      </StaggeredList>
    </section>
  );
};

export default ProductGrid;
