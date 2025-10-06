import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

interface ProductGridProps {
  products: any[];
  searchQuery: string;
  onProductClick: (product: any) => void;
  onAddToCart: (product: any, quantity: number) => void;
}

const ProductGrid = ({ products, searchQuery, onProductClick, onAddToCart }: ProductGridProps) => {

  return (
    <section className="py-12 bg-background">
      <div className="container mx-auto px-4">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {products.map((product) => (
            <Card key={product.id} className="overflow-hidden group cursor-pointer hover:shadow-lg transition-shadow">
              <div className="relative">
                {product.badge && (
                  <div className="absolute top-2 left-2 z-10 bg-warning text-warning-foreground px-3 py-1 rounded-full text-xs font-bold">
                    {product.badge}
                  </div>
                )}
                <div className="aspect-square overflow-hidden rounded-t-lg" onClick={() => onProductClick(product)}>
                  <img
                    src={product.product_images?.[0]?.image_url || ""}
                    alt={product.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                </div>
              </div>
              <div className="p-4">
                <h3 className="font-semibold mb-2 line-clamp-2">{product.name}</h3>
                <div className="mb-3">
                  <div className="text-2xl font-bold text-secondary">
                    R$ {product.current_price.toFixed(2)}
                  </div>
                </div>
                <Button className="w-full bg-foreground hover:bg-foreground/90 text-background" onClick={(e) => { e.stopPropagation(); onAddToCart(product, 1); }}>
                  Adicionar
                </Button>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
};

export default ProductGrid;
