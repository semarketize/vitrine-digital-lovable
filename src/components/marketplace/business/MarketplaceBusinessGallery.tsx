import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Image as ImageIcon, ChevronLeft, ChevronRight, X } from "lucide-react";
import { SectionHeader, HorizontalScroll } from "../shared";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
} from "@/components/ui/dialog";

interface MarketplaceBusinessGalleryProps {
  storeId?: string;
  profileId?: string;
}

interface GalleryImage {
  id: string;
  image_url: string;
  caption: string | null;
  order_position: number;
}

export function MarketplaceBusinessGallery({ storeId, profileId }: MarketplaceBusinessGalleryProps) {
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);

  const { data: images } = useQuery({
    queryKey: ["marketplace-gallery-public", storeId, profileId],
    queryFn: async () => {
      let query = supabase
        .from("marketplace_gallery")
        .select("id, image_url, caption, order_position")
        .eq("is_active", true)
        .order("order_position");

      if (storeId) {
        query = query.eq("store_id", storeId);
      } else if (profileId) {
        query = query.eq("profile_id", profileId);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data as GalleryImage[];
    },
    enabled: !!(storeId || profileId),
  });

  if (!images || images.length === 0) return null;

  const openLightbox = (index: number) => {
    setCurrentIndex(index);
    setLightboxOpen(true);
  };

  const goToPrevious = () => {
    setCurrentIndex((prev) => (prev === 0 ? images.length - 1 : prev - 1));
  };

  const goToNext = () => {
    setCurrentIndex((prev) => (prev === images.length - 1 ? 0 : prev + 1));
  };

  return (
    <>
      <section className="space-y-4">
        <SectionHeader
          icon={ImageIcon}
          iconBgColor="from-violet-100 to-purple-100 dark:from-violet-900/30 dark:to-purple-900/30"
          iconColor="text-violet-500"
          title="Galeria"
        />

        <HorizontalScroll>
          {images.map((image, index) => (
            <button
              key={image.id}
              onClick={() => openLightbox(index)}
              className="flex-shrink-0 w-32 sm:w-40 aspect-square rounded-xl overflow-hidden bg-muted hover:opacity-90 transition-opacity focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
            >
              <img
                src={image.image_url}
                alt={image.caption || `Foto ${index + 1}`}
                className="w-full h-full object-cover"
                loading="lazy"
              />
            </button>
          ))}
        </HorizontalScroll>
      </section>

      {/* Lightbox Dialog */}
      <Dialog open={lightboxOpen} onOpenChange={setLightboxOpen}>
        <DialogContent className="max-w-4xl p-0 bg-black/95 border-none">
          <div className="relative">
            {/* Close button */}
            <Button
              variant="ghost"
              size="icon"
              className="absolute top-2 right-2 z-10 text-white hover:bg-white/20"
              onClick={() => setLightboxOpen(false)}
            >
              <X className="w-5 h-5" />
            </Button>

            {/* Navigation buttons */}
            {images.length > 1 && (
              <>
                <Button
                  variant="ghost"
                  size="icon"
                  className="absolute left-2 top-1/2 -translate-y-1/2 z-10 text-white hover:bg-white/20"
                  onClick={goToPrevious}
                >
                  <ChevronLeft className="w-6 h-6" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="absolute right-2 top-1/2 -translate-y-1/2 z-10 text-white hover:bg-white/20"
                  onClick={goToNext}
                >
                  <ChevronRight className="w-6 h-6" />
                </Button>
              </>
            )}

            {/* Image */}
            <div className="flex items-center justify-center min-h-[50vh] max-h-[80vh] p-4">
              <img
                src={images[currentIndex].image_url}
                alt={images[currentIndex].caption || `Foto ${currentIndex + 1}`}
                className="max-w-full max-h-[75vh] object-contain rounded-lg"
              />
            </div>

            {/* Caption */}
            {images[currentIndex].caption && (
              <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black/80 to-transparent">
                <p className="text-white text-center">{images[currentIndex].caption}</p>
              </div>
            )}

            {/* Counter */}
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 text-white/70 text-sm">
              {currentIndex + 1} / {images.length}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
