import { useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Store } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SearchAutocomplete } from "@/components/marketplace/SearchAutocomplete";
import { PageBanner } from "@/components/marketplace/PageBanner";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

interface MobileSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface Category {
  id: string;
  name: string;
  label: string;
  slug: string;
  icon: string;
  color: string;
  stores_count: number;
}

export function MobileSearchModal({ isOpen, onClose }: MobileSearchModalProps) {
  const { city: citySlug } = useParams<{ city?: string }>();
  const navigate = useNavigate();

  // Fetch popular categories
  const { data: categories, isLoading: isLoadingCategories } = useQuery({
    queryKey: ["mobile-search-categories"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("marketplace_categories")
        .select("id, name, label, slug, icon, color, stores_count")
        .eq("is_active", true)
        .is("parent_category_id", null)
        .neq("name", "all")
        .order("stores_count", { ascending: false })
        .limit(8);
      if (error) throw error;
      return data as Category[];
    },
    staleTime: 1000 * 60 * 5,
    enabled: isOpen,
  });

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }

    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  const handleCategoryClick = (categorySlug: string) => {
    const path = citySlug 
      ? `/${citySlug}/categoria/${categorySlug}`
      : `/categoria/${categorySlug}`;
    navigate(path);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-x-0 top-0 bottom-[64px] z-[60] bg-background flex flex-col">
      {/* Header */}
      <div className="flex items-center gap-2 p-3 border-b border-border bg-background">
        <Button
          variant="ghost"
          size="icon"
          className="h-10 w-10 flex-shrink-0"
          onClick={onClose}
        >
          <ArrowLeft className="h-5 w-5" />
        </Button>
        
        <SearchAutocomplete 
          autoFocus={false}
          placeholder="Buscar por vitrines, produtos, serviços..."
          onResultClick={onClose}
        />
      </div>

      {/* Content area with scroll */}
      <div className="flex-1 overflow-y-auto p-4 space-y-6">
        {/* Mobile Search Banner */}
        <PageBanner 
          placement="search" 
          citySlug={citySlug}
          mobileOnly
        />

        {/* Popular Categories Section */}
        <div>
          <h3 className="text-sm font-semibold text-foreground mb-3">
            Categorias populares
          </h3>
          
          {isLoadingCategories ? (
            <div className="grid grid-cols-4 gap-3">
              {[...Array(8)].map((_, i) => (
                <div key={i} className="flex flex-col items-center gap-2">
                  <Skeleton className="w-14 h-14 rounded-full" />
                  <Skeleton className="w-12 h-3" />
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-4 gap-3">
              {categories?.map((category) => (
                <button
                  key={category.id}
                  onClick={() => handleCategoryClick(category.slug)}
                  className={cn(
                    "flex flex-col items-center gap-2 p-2 rounded-xl",
                    "transition-all duration-200 active:scale-95",
                    "hover:bg-muted/50"
                  )}
                >
                  <div
                    className="w-12 h-12 rounded-full flex items-center justify-center shadow-sm"
                    style={{ backgroundColor: category.color }}
                  >
                    <Store className="h-5 w-5 text-white" />
                  </div>
                  <span className="text-[11px] font-medium text-muted-foreground text-center line-clamp-2 leading-tight">
                    {category.label}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
