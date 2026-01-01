import { useNavigate, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { LazyImage } from "@/components/ui/lazy-image";
import { ImageIcon } from "lucide-react";

interface PromotionBanner {
  id: string;
  title: string | null;
  image_url: string;
  destination_type: string;
  destination_url: string | null;
  destination_message: string | null;
}

interface PromotionBannerCardProps {
  banner: PromotionBanner;
  storeWhatsapp?: string;
}

export function PromotionBannerCard({ banner, storeWhatsapp }: PromotionBannerCardProps) {
  const navigate = useNavigate();
  const { city, slug } = useParams();

  // Fetch store data if needed for WhatsApp
  const { data: store } = useQuery({
    queryKey: ["store-whatsapp", storeWhatsapp],
    queryFn: async () => {
      if (storeWhatsapp) return { whatsapp: storeWhatsapp };
      return null;
    },
    enabled: banner.destination_type === "whatsapp" && !storeWhatsapp,
  });

  const handleClick = () => {
    switch (banner.destination_type) {
      case "whatsapp":
        const phone = storeWhatsapp || store?.whatsapp;
        if (phone) {
          const cleanPhone = phone.replace(/\D/g, "");
          const message = banner.destination_message || "Olá! Vi a promoção e gostaria de saber mais.";
          window.open(`https://wa.me/55${cleanPhone}?text=${encodeURIComponent(message)}`, "_blank");
        }
        break;
      case "store":
        if (city && slug) {
          navigate(`/${city}/negocio/${slug}`);
        }
        break;
      case "external_url":
        if (banner.destination_url) {
          window.open(banner.destination_url, "_blank");
        }
        break;
      default:
        break;
    }
  };

  const fallbackContent = (
    <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-orange-50 to-amber-50 dark:from-orange-900/20 dark:to-amber-900/20">
      <ImageIcon className="h-6 w-6 text-muted-foreground/40" />
    </div>
  );

  return (
    <div
      onClick={handleClick}
      className="flex-shrink-0 w-[80px] sm:w-[100px] cursor-pointer group"
    >
      <div className="relative aspect-[3/4] rounded-xl overflow-hidden bg-gradient-to-br from-orange-100 to-amber-100 dark:from-orange-900/30 dark:to-amber-900/30 p-[2px]">
        <div className="w-full h-full rounded-[10px] overflow-hidden bg-card">
          <LazyImage
            src={banner.image_url}
            alt={banner.title || "Banner promocional"}
            className="group-hover:scale-105 transition-transform duration-300"
            fallback={fallbackContent}
          />
        </div>
        
        {/* Subtle gradient overlay at bottom for title */}
        {banner.title && (
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/60 to-transparent p-2 rounded-b-xl">
            <p className="text-white text-xs font-medium text-center line-clamp-2">
              {banner.title}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
