import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

interface ProductGridProps {
  searchQuery: string;
}

const ProductGrid = ({ searchQuery }: ProductGridProps) => {
  const products = [
    {
      id: 1,
      name: "Meleira com Abelhas coloridas",
      price: 119.99,
      image: "https://images.unsplash.com/photo-1600271886742-f049cd451bba?w=400&h=400&fit=crop",
      badge: "Últimas unidades",
    },
    {
      id: 2,
      name: "Conjunto 4 colheres Flores Dourado",
      price: 65.0,
      image: "https://images.unsplash.com/photo-1600271886742-f049cd451bba?w=400&h=400&fit=crop",
    },
    {
      id: 3,
      name: "Travessa Media Flowers",
      price: 140.5,
      image: "https://images.unsplash.com/photo-1600271886742-f049cd451bba?w=400&h=400&fit=crop",
    },
    {
      id: 4,
      name: "Travessa pequena Flowers",
      price: 99.9,
      image: "https://images.unsplash.com/photo-1600271886742-f049cd451bba?w=400&h=400&fit=crop",
    },
  ];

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
                <div className="aspect-square overflow-hidden rounded-t-lg">
                  <img
                    src={product.image}
                    alt={product.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                </div>
              </div>
              <div className="p-4">
                <h3 className="font-semibold mb-2 line-clamp-2">{product.name}</h3>
                <div className="mb-3">
                  <div className="text-2xl font-bold text-secondary">
                    R$ {product.price.toFixed(2)}
                  </div>
                </div>
                <Button className="w-full bg-foreground hover:bg-foreground/90 text-background">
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
