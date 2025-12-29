import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/lib/utils";

interface Product {
  id: string;
  name: string;
  current_price: number;
  original_price: number | null;
  product_images: { image_url: string }[];
}

interface OfferProductCardProps {
  product: Product;
  onClick?: () => void;
}

export function OfferProductCard({ product, onClick }: OfferProductCardProps) {
  const calculateDiscount = (current: number, original: number) => {
    return Math.round(((original - current) / original) * 100);
  };

  return (
    <div
      onClick={onClick}
      className="flex-shrink-0 w-[130px] sm:w-[150px] rounded-xl overflow-hidden border border-border/40 bg-card hover:shadow-md hover:-translate-y-0.5 transition-all duration-300 cursor-pointer group"
    >
      <div className="relative aspect-square bg-muted overflow-hidden">
        {product.product_images?.[0]?.image_url ? (
          <img
            src={product.product_images[0].image_url}
            alt={product.name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-muted-foreground text-xs">
            Sem imagem
          </div>
        )}
        {product.original_price && (
          <Badge className="absolute top-1.5 left-1.5 bg-orange-500 hover:bg-orange-600 text-white border-0 font-semibold text-xs px-1.5 py-0.5">
            -{calculateDiscount(product.current_price, product.original_price)}%
          </Badge>
        )}
      </div>
      <div className="p-2 space-y-0.5">
        <p className="text-xs font-medium line-clamp-1 leading-tight">{product.name}</p>
        <div>
          {product.original_price && (
            <p className="text-[10px] text-muted-foreground line-through">
              {formatCurrency(product.original_price)}
            </p>
          )}
          <p className="text-sm font-bold text-green-600 dark:text-green-500">
            {formatCurrency(product.current_price)}
          </p>
        </div>
      </div>
    </div>
  );
}
