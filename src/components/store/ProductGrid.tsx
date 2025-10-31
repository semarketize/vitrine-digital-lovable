import { ProductCard } from "./ProductCard";

interface ProductGridProps {
  products: any[];
  store: any;
  showTitle?: boolean;
  onProductClick: (product: any) => void;
  onAddToCart: (product: any, quantity: number) => void;
}

const ProductGrid = ({
  products,
  store,
  showTitle = false,
  onProductClick,
  onAddToCart,
}: ProductGridProps) => {
  if (!products || products.length === 0) return null;

  return (
    <section>
      {showTitle && (
        <div className="mb-4 sm:mb-6 lg:mb-8">
          <h2 className="text-lg sm:text-xl lg:text-3xl font-bold text-slate-900">
            Veja nossos outros Produtos
          </h2>
          <p className="text-xs sm:text-sm lg:text-base text-slate-600 mt-1">
            Explore toda nossa coleção
          </p>
        </div>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 lg:gap-6">
        {products.map((product) => (
          <div key={product.id} className="h-full">
            <ProductCard
              product={product}
              store={store}
              onProductClick={onProductClick}
              onAddToCart={onAddToCart}
            />
          </div>
        ))}
      </div>
    </section>
  );
};

export default ProductGrid;
