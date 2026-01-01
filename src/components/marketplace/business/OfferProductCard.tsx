import { Badge } from "@/components/ui/badge";
import { LazyImage } from "@/components/ui/lazy-image";
import { formatCurrency } from "@/lib/utils";
import { ImageOff } from "lucide-react";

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

  const fallbackContent = (
    <div className="w-full h-full flex items-center justify-center text-muted-foreground text-xs">
      <ImageOff className="h-8 w-8 text-muted-foreground/40" />
    </div>
  );

  return (
    <div
      onClick={onClick}
      className="flex-shrink-0 w-[180px] sm:w-[200px] rounded-xl overflow-hidden border border-border/40 bg-card hover:shadow-md hover:-translate-y-0.5 transition-all duration-300 cursor-pointer group"
    >
      <div className="relative aspect-square bg-muted overflow-hidden">
        {product.product_images?.[0]?.image_url ? (
          <LazyImage
            src={product.product_images[0].image_url}
            alt={product.name}
            className="group-hover:scale-105 transition-transform duration-300"
            fallback={fallbackContent}
          />
        ) : (
          fallbackContent
        )}
        {product.original_price && (
          <Badge className="absolute top-1.5 left-1.5 bg-orange-500 hover:bg-orange-600 text-white border-0 font-semibold text-xs px-1.5 py-0.5">
            -{calculateDiscount(product.current_price, product.original_price)}%
          </Badge>
        )}
      </div>
      <div className="p-3 space-y-1.5">
        <p className="text-base font-medium line-clamp-2 leading-tight">{product.name}</p>
        <div>
          {product.original_price && (
            <p className="text-sm text-muted-foreground line-through">
              {formatCurrency(product.original_price)}
            </p>
          )}
          <p className="text-lg font-bold text-green-600 dark:text-green-500">
            {formatCurrency(product.current_price)}
          </p>
        </div>
      </div>
    </div>
  );
}
