import { Star, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

interface FeaturedProductsProps {
  products: any[];
  onProductClick: (product: any) => void;
  onAddToCart: (product: any, quantity: number) => void;
}

const FeaturedProducts = ({ products, onProductClick, onAddToCart }: FeaturedProductsProps) => {
  if (!products || products.length === 0) return null;

  return (
    <section className="py-12 bg-background">
      <div className="container mx-auto px-4">
        <div className="mb-8">
          <h2 className="text-2xl font-bold mb-2">Melhores Ofertas</h2>
          <p className="text-muted-foreground">
            Produtos selecionados com condições imperdíveis para você!
          </p>
        </div>

        <div className="relative">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {products.map((product) => (
              <Card key={product.id} className="overflow-hidden group cursor-pointer hover:shadow-lg transition-shadow" onClick={() => onProductClick(product)}>
                <div className="relative">
                  <div className="absolute top-2 left-2 z-10 bg-warning text-warning-foreground px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1">
                    <Star className="w-3 h-3 fill-current" />
                    Destaque
                  </div>
                  <div className="aspect-square overflow-hidden rounded-t-lg">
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
                    {product.payment_conditions && <div className="text-sm text-secondary">{product.payment_conditions}</div>}
                  </div>
                  <Button className="w-full bg-primary hover:bg-primary/90" onClick={(e) => { e.stopPropagation(); onAddToCart(product, 1); }}>
                    Adicionar
                  </Button>
                </div>
              </Card>
            ))}
          </div>

          <button className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-4 w-10 h-10 rounded-full bg-white shadow-lg flex items-center justify-center hover:bg-muted transition-colors">
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-4 w-10 h-10 rounded-full bg-white shadow-lg flex items-center justify-center hover:bg-muted transition-colors">
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </div>
    </section>
  );
};

export default FeaturedProducts;
