import { memo, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { cn } from "@/lib/utils";
import { 
  SlidersHorizontal, 
  X, 
  ChevronDown,
  Percent,
  BadgeDollarSign,
  Globe,
  MapPin,
  ArrowDownUp,
  Utensils,
  Shirt,
  Sparkles,
  PawPrint,
  ShoppingCart,
  Wrench,
  Pill,
  Dumbbell,
  Home,
  Car,
  BookOpen,
  Gift,
  Building,
  Briefcase,
  Store,
  type LucideIcon
} from "lucide-react";

// ============ Types ============
export interface CouponFiltersType {
  discountType?: 'percentage' | 'fixed';
  usageType?: 'online' | 'in_store' | 'both';
  minDiscount?: number;
  maxMinPurchase?: number;
  hasNoMinPurchase?: boolean;
  category?: string;
  sortBy?: 'discount_desc' | 'discount_asc' | 'expiring_soon' | 'newest';
}

interface CouponFiltersProps {
  filters: CouponFiltersType;
  onFiltersChange: (filters: CouponFiltersType) => void;
  categoryCounts: Record<string, number>;
  totalCoupons: number;
  filteredCount: number;
}

interface CategoryItem {
  id: string;
  name: string;
  label: string;
  icon?: string;
  color?: string;
}

// ============ Icon Mapping ============
const categoryIcons: Record<string, LucideIcon> = {
  "Restaurante": Utensils,
  "Alimentação": Utensils,
  "Moda": Shirt,
  "Beleza": Sparkles,
  "Pet Shop": PawPrint,
  "Mercado": ShoppingCart,
  "Serviços": Wrench,
  "Farmácia": Pill,
  "Fitness": Dumbbell,
  "Casa": Home,
  "Automotivo": Car,
  "Livraria": BookOpen,
  "Presentes": Gift,
  "Imobiliária": Building,
  "Profissional": Briefcase,
};

const getCategoryIcon = (name: string): LucideIcon => {
  return categoryIcons[name] || Store;
};

// ============ Quick Category Filter (Horizontal Carousel) ============
export const QuickCategoryFilter = memo(function QuickCategoryFilter({
  filters,
  onFiltersChange,
  categoryCounts,
  categories,
}: {
  filters: CouponFiltersType;
  onFiltersChange: (filters: CouponFiltersType) => void;
  categoryCounts: Record<string, number>;
  categories: CategoryItem[];
}) {
  const handleCategoryClick = (categoryName: string) => {
    if (filters.category === categoryName) {
      const newFilters = { ...filters };
      delete newFilters.category;
      onFiltersChange(newFilters);
    } else {
      onFiltersChange({ ...filters, category: categoryName });
    }
  };

  const clearCategory = () => {
    const newFilters = { ...filters };
    delete newFilters.category;
    onFiltersChange(newFilters);
  };

  return (
    <div className="overflow-x-auto scrollbar-hide -mx-4 px-4 pb-1">
      <div className="flex gap-2 w-max">
        <Button
          variant={!filters.category ? "default" : "outline"}
          size="sm"
          className="rounded-full whitespace-nowrap h-9"
          onClick={clearCategory}
        >
          Todos
        </Button>
        {categories.map((cat) => {
          const Icon = getCategoryIcon(cat.name);
          const count = categoryCounts[cat.name] || 0;
          const isActive = filters.category === cat.name;

          return (
            <Button
              key={cat.id}
              variant={isActive ? "default" : "outline"}
              size="sm"
              className={cn(
                "rounded-full whitespace-nowrap gap-1.5 h-9 relative pr-3",
                count === 0 && "opacity-50"
              )}
              onClick={() => handleCategoryClick(cat.name)}
              disabled={count === 0}
            >
              <Icon className="h-4 w-4" />
              {cat.label}
              {count > 0 && (
                <Badge
                  variant="secondary"
                  className={cn(
                    "ml-1 h-5 min-w-5 text-[10px] px-1.5",
                    isActive && "bg-primary-foreground/20 text-primary-foreground"
                  )}
                >
                  {count}
                </Badge>
              )}
            </Button>
          );
        })}
      </div>
    </div>
  );
});

// ============ Sort Select (Standalone) ============
export const CouponSortSelect = memo(function CouponSortSelect({
  value,
  onChange,
}: {
  value?: CouponFiltersType['sortBy'];
  onChange: (value: CouponFiltersType['sortBy']) => void;
}) {
  return (
    <Select
      value={value || 'discount_desc'}
      onValueChange={(v) => onChange(v as CouponFiltersType['sortBy'])}
    >
      <SelectTrigger className="w-[160px] h-9">
        <ArrowDownUp className="h-4 w-4 mr-2 text-muted-foreground" />
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="discount_desc">Maior desconto</SelectItem>
        <SelectItem value="discount_asc">Menor desconto</SelectItem>
        <SelectItem value="expiring_soon">Expirando logo</SelectItem>
        <SelectItem value="newest">Mais recentes</SelectItem>
      </SelectContent>
    </Select>
  );
});

// ============ Filter Content (for Sheet and Sidebar) ============
const FilterContent = memo(function FilterContent({ 
  filters, 
  onFiltersChange, 
  categoryCounts,
  categories,
  showCategories = true,
  showSort = true,
}: { 
  filters: CouponFiltersType;
  onFiltersChange: (filters: CouponFiltersType) => void;
  categoryCounts: Record<string, number>;
  categories: CategoryItem[];
  showCategories?: boolean;
  showSort?: boolean;
}) {
  const updateFilter = <K extends keyof CouponFiltersType>(key: K, value: CouponFiltersType[K]) => {
    onFiltersChange({ ...filters, [key]: value });
  };

  const clearFilter = (key: keyof CouponFiltersType) => {
    const newFilters = { ...filters };
    delete newFilters[key];
    onFiltersChange(newFilters);
  };

  const clearAllFilters = () => {
    onFiltersChange({});
  };

  const activeFilterCount = Object.keys(filters).filter(k => filters[k as keyof CouponFiltersType] !== undefined).length;

  return (
    <div className="space-y-6">
      {/* Clear All */}
      {activeFilterCount > 0 && (
        <div className="flex items-center justify-between">
          <span className="text-sm text-muted-foreground">
            {activeFilterCount} {activeFilterCount === 1 ? 'filtro ativo' : 'filtros ativos'}
          </span>
          <Button variant="ghost" size="sm" onClick={clearAllFilters} className="text-destructive hover:text-destructive">
            <X className="h-4 w-4 mr-1" />
            Limpar
          </Button>
        </div>
      )}

      {/* Sort (optional) */}
      {showSort && (
        <>
          <div className="space-y-3">
            <Label className="text-sm font-medium flex items-center gap-2">
              <ArrowDownUp className="h-4 w-4" />
              Ordenar por
            </Label>
            <Select 
              value={filters.sortBy || 'discount_desc'} 
              onValueChange={(v) => updateFilter('sortBy', v as CouponFiltersType['sortBy'])}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="discount_desc">Maior desconto</SelectItem>
                <SelectItem value="discount_asc">Menor desconto</SelectItem>
                <SelectItem value="expiring_soon">Expirando em breve</SelectItem>
                <SelectItem value="newest">Mais recentes</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Separator />
        </>
      )}

      {/* Categories (optional) */}
      {showCategories && (
        <>
          <Collapsible defaultOpen>
            <CollapsibleTrigger className="flex items-center justify-between w-full">
              <Label className="text-sm font-medium">Categorias</Label>
              <ChevronDown className="h-4 w-4 text-muted-foreground transition-transform duration-200 [[data-state=open]>&]:rotate-180" />
            </CollapsibleTrigger>
            <CollapsibleContent className="pt-3">
              <div className="grid grid-cols-2 gap-2">
                {categories.map((cat) => {
                  const Icon = getCategoryIcon(cat.name);
                  const count = categoryCounts[cat.name] || 0;
                  const isActive = filters.category === cat.name;
                  
                  return (
                    <Button
                      key={cat.id}
                      variant={isActive ? "default" : "outline"}
                      size="sm"
                      className={cn(
                        "flex flex-col items-center gap-1 h-auto py-2.5 px-2 text-[11px] relative",
                        isActive && "ring-2 ring-primary ring-offset-2",
                        count === 0 && "opacity-50"
                      )}
                      onClick={() => isActive ? clearFilter('category') : updateFilter('category', cat.name)}
                      disabled={count === 0}
                    >
                      <Icon className="h-4 w-4" />
                      <span className="line-clamp-1 text-center">{cat.label}</span>
                      {count > 0 && (
                        <Badge 
                          variant="secondary" 
                          className={cn(
                            "absolute -top-1.5 -right-1.5 h-5 min-w-5 text-[10px] px-1",
                            isActive && "bg-primary-foreground text-primary"
                          )}
                        >
                          {count}
                        </Badge>
                      )}
                    </Button>
                  );
                })}
              </div>
            </CollapsibleContent>
          </Collapsible>
          <Separator />
        </>
      )}

      {/* Discount Type */}
      <Collapsible defaultOpen>
        <CollapsibleTrigger className="flex items-center justify-between w-full">
          <Label className="text-sm font-medium">Tipo de Desconto</Label>
          <ChevronDown className="h-4 w-4 text-muted-foreground transition-transform duration-200 [[data-state=open]>&]:rotate-180" />
        </CollapsibleTrigger>
        <CollapsibleContent className="pt-3">
          <RadioGroup 
            value={filters.discountType || ''} 
            onValueChange={(v) => v ? updateFilter('discountType', v as 'percentage' | 'fixed') : clearFilter('discountType')}
          >
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="" id="dt-all" />
              <Label htmlFor="dt-all" className="font-normal cursor-pointer">Todos</Label>
            </div>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="percentage" id="dt-percent" />
              <Label htmlFor="dt-percent" className="font-normal cursor-pointer flex items-center gap-2">
                <Percent className="h-4 w-4" /> Porcentagem (%)
              </Label>
            </div>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="fixed" id="dt-fixed" />
              <Label htmlFor="dt-fixed" className="font-normal cursor-pointer flex items-center gap-2">
                <BadgeDollarSign className="h-4 w-4" /> Valor Fixo (R$)
              </Label>
            </div>
          </RadioGroup>
        </CollapsibleContent>
      </Collapsible>

      <Separator />

      {/* Usage Type */}
      <Collapsible defaultOpen>
        <CollapsibleTrigger className="flex items-center justify-between w-full">
          <Label className="text-sm font-medium">Onde Usar</Label>
          <ChevronDown className="h-4 w-4 text-muted-foreground transition-transform duration-200 [[data-state=open]>&]:rotate-180" />
        </CollapsibleTrigger>
        <CollapsibleContent className="pt-3">
          <RadioGroup 
            value={filters.usageType || ''} 
            onValueChange={(v) => v ? updateFilter('usageType', v as 'online' | 'in_store' | 'both') : clearFilter('usageType')}
          >
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="" id="ut-all" />
              <Label htmlFor="ut-all" className="font-normal cursor-pointer">Todos</Label>
            </div>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="online" id="ut-online" />
              <Label htmlFor="ut-online" className="font-normal cursor-pointer flex items-center gap-2">
                <Globe className="h-4 w-4 text-blue-500" /> Online
              </Label>
            </div>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="in_store" id="ut-store" />
              <Label htmlFor="ut-store" className="font-normal cursor-pointer flex items-center gap-2">
                <MapPin className="h-4 w-4 text-green-500" /> Presencial
              </Label>
            </div>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="both" id="ut-both" />
              <Label htmlFor="ut-both" className="font-normal cursor-pointer flex items-center gap-2">
                <Globe className="h-4 w-4 text-purple-500" /> Online + Presencial
              </Label>
            </div>
          </RadioGroup>
        </CollapsibleContent>
      </Collapsible>

      <Separator />

      {/* Min Discount Value */}
      <Collapsible>
        <CollapsibleTrigger className="flex items-center justify-between w-full">
          <Label className="text-sm font-medium">Desconto Mínimo</Label>
          <ChevronDown className="h-4 w-4 text-muted-foreground transition-transform duration-200 [[data-state=open]>&]:rotate-180" />
        </CollapsibleTrigger>
        <CollapsibleContent className="pt-3 space-y-3">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Valor mínimo</span>
            <span className="font-medium">{filters.minDiscount || 0}%</span>
          </div>
          <Slider
            value={[filters.minDiscount || 0]}
            onValueChange={([v]) => v > 0 ? updateFilter('minDiscount', v) : clearFilter('minDiscount')}
            max={100}
            step={5}
            className="w-full"
          />
        </CollapsibleContent>
      </Collapsible>

      <Separator />

      {/* No Minimum Purchase */}
      <div className="flex items-center justify-between">
        <Label htmlFor="no-min" className="text-sm font-medium cursor-pointer">
          Sem valor mínimo de compra
        </Label>
        <Switch
          id="no-min"
          checked={filters.hasNoMinPurchase || false}
          onCheckedChange={(checked) => checked ? updateFilter('hasNoMinPurchase', true) : clearFilter('hasNoMinPurchase')}
        />
      </div>

      {/* Max Minimum Purchase */}
      {!filters.hasNoMinPurchase && (
        <Collapsible>
          <CollapsibleTrigger className="flex items-center justify-between w-full">
            <Label className="text-sm font-medium">Limite de Valor Mínimo</Label>
            <ChevronDown className="h-4 w-4 text-muted-foreground transition-transform duration-200 [[data-state=open]>&]:rotate-180" />
          </CollapsibleTrigger>
          <CollapsibleContent className="pt-3 space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Até</span>
              <span className="font-medium">R$ {filters.maxMinPurchase || 500}</span>
            </div>
            <Slider
              value={[filters.maxMinPurchase || 500]}
              onValueChange={([v]) => v < 500 ? updateFilter('maxMinPurchase', v) : clearFilter('maxMinPurchase')}
              min={10}
              max={500}
              step={10}
              className="w-full"
            />
          </CollapsibleContent>
        </Collapsible>
      )}
    </div>
  );
});

// ============ Active Filter Chips ============
export const ActiveFilterChips = memo(function ActiveFilterChips({
  filters,
  onFiltersChange,
  categories,
}: {
  filters: CouponFiltersType;
  onFiltersChange: (filters: CouponFiltersType) => void;
  categories: CategoryItem[];
}) {
  const removeFilter = (key: keyof CouponFiltersType) => {
    const newFilters = { ...filters };
    delete newFilters[key];
    onFiltersChange(newFilters);
  };

  const getCategoryLabel = (name: string) => {
    return categories.find(c => c.name === name)?.label || name;
  };

  const chips: Array<{ key: keyof CouponFiltersType; label: string }> = [];

  if (filters.category) {
    chips.push({ key: 'category', label: getCategoryLabel(filters.category) });
  }
  if (filters.discountType) {
    chips.push({ key: 'discountType', label: filters.discountType === 'percentage' ? 'Porcentagem' : 'Valor Fixo' });
  }
  if (filters.usageType) {
    const usageLabels = { online: 'Online', in_store: 'Presencial', both: 'Online + Presencial' };
    chips.push({ key: 'usageType', label: usageLabels[filters.usageType] });
  }
  if (filters.minDiscount) {
    chips.push({ key: 'minDiscount', label: `Mín. ${filters.minDiscount}%` });
  }
  if (filters.hasNoMinPurchase) {
    chips.push({ key: 'hasNoMinPurchase', label: 'Sem mínimo' });
  }
  if (filters.maxMinPurchase) {
    chips.push({ key: 'maxMinPurchase', label: `Até R$ ${filters.maxMinPurchase}` });
  }

  if (chips.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-2">
      {chips.map(({ key, label }) => (
        <Badge 
          key={key} 
          variant="secondary" 
          className="gap-1 pr-1 cursor-pointer hover:bg-secondary/80"
          onClick={() => removeFilter(key)}
        >
          {label}
          <X className="h-3 w-3" />
        </Badge>
      ))}
    </div>
  );
});

// ============ Filters Sheet (Mobile) ============
export const CouponFiltersSheet = memo(function CouponFiltersSheet({
  filters,
  onFiltersChange,
  categoryCounts,
  categories,
}: {
  filters: CouponFiltersType;
  onFiltersChange: (filters: CouponFiltersType) => void;
  categoryCounts: Record<string, number>;
  categories: CategoryItem[];
}) {
  const activeFilterCount = useMemo(() => {
    // Don't count category since it's in the quick filter
    const { category, sortBy, ...rest } = filters;
    return Object.keys(rest).filter(k => rest[k as keyof typeof rest] !== undefined).length;
  }, [filters]);

  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2 h-9">
          <SlidersHorizontal className="h-4 w-4" />
          Mais filtros
          {activeFilterCount > 0 && (
            <Badge variant="default" className="h-5 min-w-5 px-1.5">
              {activeFilterCount}
            </Badge>
          )}
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="w-[300px] sm:w-[350px] p-0">
        <SheetHeader className="p-4 pb-0">
          <SheetTitle>Filtrar Cupons</SheetTitle>
        </SheetHeader>
        <ScrollArea className="h-[calc(100vh-80px)] px-4 pb-4">
          <FilterContent 
            filters={filters} 
            onFiltersChange={onFiltersChange} 
            categoryCounts={categoryCounts}
            categories={categories}
            showCategories={false}
            showSort={false}
          />
        </ScrollArea>
      </SheetContent>
    </Sheet>
  );
});

// ============ Filters Sidebar (Desktop) ============
export const CouponFiltersSidebar = memo(function CouponFiltersSidebar({
  filters,
  onFiltersChange,
  categoryCounts,
  totalCoupons,
  filteredCount,
}: CouponFiltersProps) {
  // Fetch categories
  const { data: categories = [] } = useQuery({
    queryKey: ["marketplace-categories-filters"],
    queryFn: async () => {
      const { data } = await supabase
        .from("marketplace_categories")
        .select("id, name, label, icon, color")
        .eq("is_active", true)
        .eq("level", 0)
        .neq("name", "all")
        .order("order_position");
      return data || [];
    },
    staleTime: 1000 * 60 * 10,
  });

  return (
    <aside className="hidden lg:block w-[280px] flex-shrink-0">
      <div className="sticky top-4 bg-card border border-border rounded-xl p-4">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4" />
            Filtros
          </h3>
          <Badge variant="outline" className="font-normal">
            {filteredCount} de {totalCoupons}
          </Badge>
        </div>
        <ScrollArea className="h-[calc(100vh-180px)]">
          <FilterContent 
            filters={filters} 
            onFiltersChange={onFiltersChange} 
            categoryCounts={categoryCounts}
            categories={categories}
          />
        </ScrollArea>
      </div>
    </aside>
  );
});

// ============ Main Component (Legacy - now just Sidebar) ============
export const CouponFilters = CouponFiltersSidebar;
