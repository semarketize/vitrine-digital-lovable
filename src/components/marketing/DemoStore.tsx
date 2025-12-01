import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ShoppingCart, Search, Menu, Heart, Star } from "lucide-react";
import { motion } from "framer-motion";

// Dados mockados para a loja de demonstração
const demoStore = {
  name: "Boutique Elegance",
  logo: "https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=200&h=200&fit=crop",
  banner: "https://images.unsplash.com/photo-1441984904996-e0b6ba687e04?w=1200&h=400&fit=crop",
  whatsapp: "(75) 99999-9999"
};

const demoProducts = [
  {
    id: 1,
    name: "Vestido Floral Primavera",
    price: 189.90,
    originalPrice: 249.90,
    image: "https://images.unsplash.com/photo-1595777457583-95e059d581b8?w=300&h=400&fit=crop",
    discount: 24
  },
  {
    id: 2,
    name: "Blusa Feminina Básica",
    price: 79.90,
    image: "https://images.unsplash.com/photo-1594633312681-425c7b97ccd1?w=300&h=400&fit=crop"
  },
  {
    id: 3,
    name: "Calça Jeans Premium",
    price: 159.90,
    originalPrice: 219.90,
    image: "https://images.unsplash.com/photo-1541099649105-f69ad21f3246?w=300&h=400&fit=crop",
    discount: 27
  },
  {
    id: 4,
    name: "Conjunto Executivo",
    price: 299.90,
    image: "https://images.unsplash.com/photo-1594633312681-425c7b97ccd1?w=300&h=400&fit=crop"
  }
];

const formatCurrency = (value: number) => {
  return value.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
};

export const DemoStore = () => {
  return (
    <div className="relative w-full h-full bg-background rounded-lg overflow-hidden border shadow-2xl">
      {/* Barra de navegação do browser mockada */}
      <div className="bg-muted/50 px-4 py-2 flex items-center gap-2 border-b">
        <div className="flex gap-1.5">
          <div className="w-2.5 h-2.5 rounded-full bg-red-500/60" />
          <div className="w-2.5 h-2.5 rounded-full bg-yellow-500/60" />
          <div className="w-2.5 h-2.5 rounded-full bg-green-500/60" />
        </div>
        <div className="flex-1 bg-background rounded px-3 py-1 text-xs text-muted-foreground flex items-center gap-2">
          <span className="text-green-600">🔒</span>
          <span>vitrinedigital.com.br/loja/boutique-elegance</span>
        </div>
      </div>

      {/* Conteúdo da loja com scroll */}
      <div className="h-[600px] overflow-y-auto">
        {/* Header da loja */}
        <header className="sticky top-0 z-10 bg-background/95 backdrop-blur-sm border-b">
          <div className="px-4 py-3 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Button variant="ghost" size="icon" className="md:hidden">
                <Menu className="h-5 w-5" />
              </Button>
              <img 
                src={demoStore.logo} 
                alt={demoStore.name}
                className="h-10 w-10 rounded-full object-cover border-2 border-primary"
              />
              <div className="hidden sm:block">
                <h1 className="font-bold text-lg">{demoStore.name}</h1>
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="icon" className="relative">
                <Search className="h-5 w-5" />
              </Button>
              <Button variant="ghost" size="icon" className="relative">
                <Heart className="h-5 w-5" />
              </Button>
              <Button variant="default" size="icon" className="relative">
                <ShoppingCart className="h-5 w-5" />
                <span className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-primary text-primary-foreground text-xs flex items-center justify-center font-bold">
                  0
                </span>
              </Button>
            </div>
          </div>
        </header>

        {/* Banner da loja */}
        <div className="relative w-full aspect-[3/1] overflow-hidden bg-muted">
          <img 
            src={demoStore.banner}
            alt="Banner"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent flex items-end">
            <div className="p-6 text-white">
              <Badge className="mb-2 bg-primary">Frete Grátis acima de R$ 150</Badge>
              <h2 className="text-2xl font-bold">Coleção Primavera/Verão</h2>
            </div>
          </div>
        </div>

        {/* Produtos em Destaque */}
        <div className="p-4 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold">Produtos em Destaque</h2>
            <span className="text-sm text-muted-foreground">Ver todos</span>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {demoProducts.map((product, index) => (
              <motion.div
                key={product.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
              >
                <Card className="group cursor-pointer hover:shadow-lg transition-all duration-300 overflow-hidden">
                  <div className="relative aspect-[3/4] overflow-hidden bg-muted">
                    {product.discount && (
                      <Badge className="absolute top-2 right-2 z-10 bg-red-500 text-white">
                        -{product.discount}%
                      </Badge>
                    )}
                    <img 
                      src={product.image}
                      alt={product.name}
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors" />
                  </div>
                  
                  <div className="p-3 space-y-2">
                    <h3 className="font-medium text-sm line-clamp-2 min-h-[2.5rem]">
                      {product.name}
                    </h3>
                    
                    <div className="flex items-center gap-1">
                      <Star className="h-3 w-3 fill-yellow-400 text-yellow-400" />
                      <Star className="h-3 w-3 fill-yellow-400 text-yellow-400" />
                      <Star className="h-3 w-3 fill-yellow-400 text-yellow-400" />
                      <Star className="h-3 w-3 fill-yellow-400 text-yellow-400" />
                      <Star className="h-3 w-3 fill-yellow-400 text-yellow-400" />
                      <span className="text-xs text-muted-foreground ml-1">(48)</span>
                    </div>

                    <div className="space-y-1">
                      {product.originalPrice && (
                        <p className="text-xs text-muted-foreground line-through">
                          {formatCurrency(product.originalPrice)}
                        </p>
                      )}
                      <p className="text-lg font-bold text-primary">
                        {formatCurrency(product.price)}
                      </p>
                    </div>

                    <Button 
                      size="sm" 
                      className="w-full gap-2 text-xs"
                    >
                      <ShoppingCart className="h-3 w-3" />
                      Adicionar
                    </Button>
                  </div>
                </Card>
              </motion.div>
            ))}
          </div>

          {/* Banner de confiança */}
          <div className="mt-8 p-4 bg-muted/50 rounded-lg border">
            <div className="grid grid-cols-3 gap-4 text-center">
              <div>
                <div className="text-2xl mb-1">🔒</div>
                <p className="text-xs font-medium">Compra Segura</p>
              </div>
              <div>
                <div className="text-2xl mb-1">🚚</div>
                <p className="text-xs font-medium">Entrega Rápida</p>
              </div>
              <div>
                <div className="text-2xl mb-1">💬</div>
                <p className="text-xs font-medium">Suporte 24/7</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Badge "Demonstração" */}
      <div className="absolute top-16 right-4 z-20">
        <Badge variant="secondary" className="bg-primary/90 text-primary-foreground backdrop-blur-sm shadow-lg">
          Demonstração Interativa
        </Badge>
      </div>
    </div>
  );
};
