import { useEffect, useState } from "react";
import { Filter, X, Star, ChevronDown, Package, Percent } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { supabase } from "@/integrations/supabase/client";
import { SearchFilters as SearchFiltersType } from "@/hooks/useMarketplaceSearch";
import { cn } from "@/lib/utils";

interface Category {
  id: string;
  name: string;
  label: string;
}

interface Segment {
  name: string;
  count: number;
}

interface SearchFiltersProps {
  filters: SearchFiltersType;
  onFiltersChange: (filters: SearchFiltersType) => void;
  resultCount?: number;
}

export function SearchFilters({ filters, onFiltersChange, resultCount }: SearchFiltersProps) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [segments, setSegments] = useState<Segment[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [priceRange, setPriceRange] = useState<[number, number]>([
    filters.minPrice || 0,
    filters.maxPrice || 1000,
  ]);

  useEffect(() => {
    loadCategories();
    loadSegments();
  }, []);

  async function loadCategories() {
    const { data } = await supabase
      .from("marketplace_categories")
      .select("id, name, label")
      .eq("is_active", true)
      .eq("level", 0)
      .neq("name", "all")
      .order("order_position");
    
    if (data) {
      setCategories(data);
    }
  }

  async function loadSegments() {
    const { data } = await supabase
      .from("stores_public")
      .select("business_segment")
      .not("business_segment", "is", null);
    
    if (data) {
      // Count unique segments
      const segmentCounts = data.reduce((acc: Record<string, number>, store) => {
        const segment = store.business_segment;
        if (segment) {
          acc[segment] = (acc[segment] || 0) + 1;
        }
        return acc;
      }, {});
      
      setSegments(
        Object.entries(segmentCounts)
          .map(([name, count]) => ({ name, count }))
          .sort((a, b) => b.count - a.count)
          .slice(0, 10)
      );
    }
  }

  const handlePriceChange = (value: number[]) => {
    setPriceRange([value[0], value[1]]);
  };

  const applyPriceFilter = () => {
    onFiltersChange({
      ...filters,
      minPrice: priceRange[0] > 0 ? priceRange[0] : undefined,
      maxPrice: priceRange[1] < 1000 ? priceRange[1] : undefined,
    });
  };

  const handleRatingFilter = (rating: number) => {
    onFiltersChange({
      ...filters,
      minRating: filters.minRating === rating ? undefined : rating,
    });
  };

  const handleCategoryFilter = (categoryId: string) => {
    onFiltersChange({
      ...filters,
      category: categoryId === "all" ? undefined : categoryId,
    });
  };

  const handleSegmentFilter = (segment: string) => {
    onFiltersChange({
      ...filters,
      segment: filters.segment === segment ? undefined : segment,
    });
  };

  const handleSortChange = (sortBy: string) => {
    onFiltersChange({
      ...filters,
      sortBy: sortBy as SearchFiltersType['sortBy'],
    });
  };

  const handleInStockChange = (checked: boolean) => {
    onFiltersChange({
      ...filters,
      inStock: checked || undefined,
    });
  };

  const handleOnSaleChange = (checked: boolean) => {
    onFiltersChange({
      ...filters,
      onSale: checked || undefined,
    });
  };

  const clearAllFilters = () => {
    setPriceRange([0, 1000]);
    onFiltersChange({});
  };

  const activeFiltersCount = [
    filters.category,
    filters.segment,
    filters.minPrice,
    filters.maxPrice,
    filters.minRating,
    filters.inStock,
    filters.onSale,
  ].filter(Boolean).length;

  const FilterContent = () => (
    <div className="space-y-6">
      {/* Sort */}
      <div className="space-y-3">
        <Label className="text-sm font-medium">Ordenar por</Label>
        <Select
          value={filters.sortBy || "relevance"}
          onValueChange={handleSortChange}
        >
          <SelectTrigger className="w-full">
            <SelectValue placeholder="Relevância" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="relevance">Relevância</SelectItem>
            <SelectItem value="price_asc">Menor preço</SelectItem>
            <SelectItem value="price_desc">Maior preço</SelectItem>
            <SelectItem value="rating">Melhor avaliação</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Quick filters */}
      <div className="space-y-3">
        <Label className="text-sm font-medium">Filtros rápidos</Label>
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Package className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm">Apenas em estoque</span>
            </div>
            <Switch 
              checked={filters.inStock || false} 
              onCheckedChange={handleInStockChange}
            />
          </div>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Percent className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm">Apenas promoções</span>
            </div>
            <Switch 
              checked={filters.onSale || false} 
              onCheckedChange={handleOnSaleChange}
            />
          </div>
        </div>
      </div>

      {/* Segments */}
      {segments.length > 0 && (
        <Collapsible defaultOpen>
          <CollapsibleTrigger className="flex w-full items-center justify-between py-2">
            <Label className="text-sm font-medium">Segmento</Label>
            <ChevronDown className="h-4 w-4" />
          </CollapsibleTrigger>
          <CollapsibleContent className="pt-2 space-y-1">
            {segments.map((segment) => (
              <button
                key={segment.name}
                onClick={() => handleSegmentFilter(segment.name)}
                className={cn(
                  "w-full text-left px-3 py-2 rounded-md text-sm transition-colors flex justify-between items-center",
                  filters.segment === segment.name 
                    ? "bg-primary text-primary-foreground" 
                    : "hover:bg-accent"
                )}
              >
                <span>{segment.name}</span>
                <span className={cn(
                  "text-xs",
                  filters.segment === segment.name 
                    ? "text-primary-foreground/70" 
                    : "text-muted-foreground"
                )}>
                  {segment.count}
                </span>
              </button>
            ))}
          </CollapsibleContent>
        </Collapsible>
      )}

      {/* Categories */}
      <Collapsible defaultOpen>
        <CollapsibleTrigger className="flex w-full items-center justify-between py-2">
          <Label className="text-sm font-medium">Categoria</Label>
          <ChevronDown className="h-4 w-4" />
        </CollapsibleTrigger>
        <CollapsibleContent className="pt-2 space-y-1">
          <button
            onClick={() => handleCategoryFilter("all")}
            className={cn(
              "w-full text-left px-3 py-2 rounded-md text-sm transition-colors",
              !filters.category 
                ? "bg-primary text-primary-foreground" 
                : "hover:bg-accent"
            )}
          >
            Todas as categorias
          </button>
          {categories.map((category) => (
            <button
              key={category.id}
              onClick={() => handleCategoryFilter(category.id)}
              className={cn(
                "w-full text-left px-3 py-2 rounded-md text-sm transition-colors",
                filters.category === category.id 
                  ? "bg-primary text-primary-foreground" 
                  : "hover:bg-accent"
              )}
            >
              {category.label}
            </button>
          ))}
        </CollapsibleContent>
      </Collapsible>

      {/* Price Range */}
      <Collapsible defaultOpen>
        <CollapsibleTrigger className="flex w-full items-center justify-between py-2">
          <Label className="text-sm font-medium">Faixa de preço</Label>
          <ChevronDown className="h-4 w-4" />
        </CollapsibleTrigger>
        <CollapsibleContent className="pt-4 space-y-4">
          <Slider
            value={priceRange}
            min={0}
            max={1000}
            step={10}
            onValueChange={handlePriceChange}
            onValueCommit={applyPriceFilter}
            className="w-full"
          />
          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <span>R$ {priceRange[0]}</span>
            <span>R$ {priceRange[1]}+</span>
          </div>
        </CollapsibleContent>
      </Collapsible>

      {/* Rating */}
      <Collapsible defaultOpen>
        <CollapsibleTrigger className="flex w-full items-center justify-between py-2">
          <Label className="text-sm font-medium">Avaliação mínima</Label>
          <ChevronDown className="h-4 w-4" />
        </CollapsibleTrigger>
        <CollapsibleContent className="pt-2 space-y-1">
          {[4, 3, 2, 1].map((rating) => (
            <button
              key={rating}
              onClick={() => handleRatingFilter(rating)}
              className={cn(
                "w-full flex items-center gap-2 px-3 py-2 rounded-md text-sm transition-colors",
                filters.minRating === rating 
                  ? "bg-primary text-primary-foreground" 
                  : "hover:bg-accent"
              )}
            >
              <div className="flex items-center gap-0.5">
                {[...Array(5)].map((_, i) => (
                  <Star
                    key={i}
                    className={cn(
                      "h-4 w-4",
                      i < rating 
                        ? filters.minRating === rating 
                          ? "fill-primary-foreground text-primary-foreground" 
                          : "fill-amber-400 text-amber-400"
                        : "text-muted-foreground/30"
                    )}
                  />
                ))}
              </div>
              <span>ou mais</span>
            </button>
          ))}
        </CollapsibleContent>
      </Collapsible>

      {/* Clear filters */}
      {activeFiltersCount > 0 && (
        <Button
          variant="outline"
          className="w-full"
          onClick={clearAllFilters}
        >
          <X className="h-4 w-4 mr-2" />
          Limpar filtros ({activeFiltersCount})
        </Button>
      )}
    </div>
  );

  return (
    <>
      {/* Mobile filter button */}
      <div className="lg:hidden">
        <Sheet open={isOpen} onOpenChange={setIsOpen}>
          <SheetTrigger asChild>
            <Button variant="outline" className="gap-2">
              <Filter className="h-4 w-4" />
              Filtros
              {activeFiltersCount > 0 && (
                <span className="ml-1 bg-primary text-primary-foreground rounded-full w-5 h-5 text-xs flex items-center justify-center">
                  {activeFiltersCount}
                </span>
              )}
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-80">
            <SheetHeader>
              <SheetTitle>Filtros</SheetTitle>
            </SheetHeader>
            <div className="mt-6">
              <FilterContent />
            </div>
          </SheetContent>
        </Sheet>
      </div>

      {/* Desktop sidebar */}
      <div className="hidden lg:block w-64 flex-shrink-0">
        <div className="sticky top-24 bg-background border border-border rounded-xl p-4">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold">Filtros</h3>
            {resultCount !== undefined && (
              <span className="text-sm text-muted-foreground">
                {resultCount} resultados
              </span>
            )}
          </div>
          <FilterContent />
        </div>
      </div>
    </>
  );
}
