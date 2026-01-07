import { useState, Fragment, useMemo } from "react";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { ChevronRight, ChevronLeft, Search, X } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { useNavigate, useParams } from "react-router-dom";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";

interface CategoryNode {
  id: string;
  name: string;
  order_position: number;
  parent_category_id?: string | null;
  level: number;
  subcategories?: CategoryNode[];
}

interface CategorySidebarProps {
  isOpen: boolean;
  onClose: () => void;
  store: any;
  categories: CategoryNode[];
  selectedCategory: string | null;
  onSelectCategory: (categoryId: string | null) => void;
  genderFilters: string[];
  onToggleGender: (gender: string) => void;
}

interface CategoryItemProps {
  category: CategoryNode;
  level: number;
  selectedCategory: string | null;
  expandedCategories: Set<string>;
  primaryColor: string;
  onSelect: (category: CategoryNode) => void;
  onToggleExpand: (categoryId: string) => void;
  searchQuery?: string;
}

const CategoryItem = ({
  category,
  level,
  selectedCategory,
  expandedCategories,
  primaryColor,
  onSelect,
  onToggleExpand,
  searchQuery = "",
}: CategoryItemProps) => {
  const hasSubcategories = category.subcategories && category.subcategories.length > 0;
  const isExpanded = expandedCategories.has(category.id) || searchQuery.length > 0;
  const isSelected = selectedCategory === category.id;

  // Highlight matching text
  const highlightMatch = (text: string) => {
    if (!searchQuery) return text;
    const regex = new RegExp(`(${searchQuery})`, 'gi');
    const parts = text.split(regex);
    return parts.map((part, i) => 
      regex.test(part) ? (
        <mark key={i} className="bg-primary/20 text-foreground rounded-sm px-0.5">{part}</mark>
      ) : part
    );
  };

  return (
    <Collapsible
      open={isExpanded}
      onOpenChange={() => hasSubcategories && onToggleExpand(category.id)}
    >
      <div className="relative">
        {/* Connection line for subcategories */}
        {level > 0 && (
          <div 
            className="absolute left-0 top-0 bottom-0 w-px bg-border"
            style={{ left: `${12 + (level - 1) * 16}px` }}
          />
        )}
        
        <button
          type="button"
          onClick={() => onSelect(category)}
          className={cn(
            "w-full flex items-center gap-2 py-2.5 text-left transition-all duration-200 group relative",
            "active:scale-[0.995] touch-manipulation",
            isSelected
              ? "bg-muted font-medium text-foreground"
              : "hover:bg-muted/50 text-muted-foreground hover:text-foreground"
          )}
          style={{
            paddingLeft: `${20 + level * 16}px`,
            paddingRight: '16px',
          }}
        >
          {/* Selection indicator */}
          <div 
            className={cn(
              "absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-6 rounded-r-full transition-all duration-200",
              isSelected ? "opacity-100" : "opacity-0"
            )}
            style={{ backgroundColor: primaryColor }}
          />
          
          {/* Horizontal connector for subcategories */}
          {level > 0 && (
            <div 
              className="absolute top-1/2 h-px bg-border"
              style={{ 
                left: `${12 + (level - 1) * 16}px`,
                width: '8px'
              }}
            />
          )}
          
          <span className={cn(
            "flex-1 truncate transition-colors duration-200",
            level === 0 ? "text-sm" : "text-[13px]"
          )}>
            {highlightMatch(category.name)}
          </span>
          
          {hasSubcategories && (
            <CollapsibleTrigger asChild onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                className={cn(
                  "p-1 -mr-1 rounded-md transition-all duration-200",
                  "text-muted-foreground hover:text-foreground hover:bg-muted",
                  "focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                )}
                aria-label={isExpanded ? "Recolher" : "Expandir"}
              >
                <ChevronRight 
                  className={cn(
                    "h-4 w-4 transition-transform duration-200",
                    isExpanded && "rotate-90"
                  )} 
                />
              </button>
            </CollapsibleTrigger>
          )}
        </button>
      </div>
      
      {/* Subcategories with animation */}
      {hasSubcategories && (
        <CollapsibleContent className="overflow-hidden data-[state=open]:animate-collapsible-down data-[state=closed]:animate-collapsible-up">
          <div className="relative">
            {category.subcategories!.map((sub) => (
              <CategoryItem
                key={sub.id}
                category={sub}
                level={level + 1}
                selectedCategory={selectedCategory}
                expandedCategories={expandedCategories}
                primaryColor={primaryColor}
                onSelect={onSelect}
                onToggleExpand={onToggleExpand}
                searchQuery={searchQuery}
              />
            ))}
          </div>
        </CollapsibleContent>
      )}
    </Collapsible>
  );
};

export const CategorySidebar = ({
  isOpen,
  onClose,
  store,
  categories = [],
  selectedCategory,
  onSelectCategory,
  genderFilters,
  onToggleGender,
}: CategorySidebarProps) => {
  const navigate = useNavigate();
  const { slug } = useParams();
  const primaryColor = store?.primary_color || "#1e40af";
  
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set());
  const [breadcrumb, setBreadcrumb] = useState<Array<{id: string, name: string}>>([]);
  const [searchQuery, setSearchQuery] = useState("");

  // Filter categories recursively based on search query
  const filterCategories = (cats: CategoryNode[], query: string): CategoryNode[] => {
    if (!query.trim()) return cats;
    
    const lowerQuery = query.toLowerCase();
    
    return cats.reduce<CategoryNode[]>((acc, cat) => {
      const nameMatches = cat.name.toLowerCase().includes(lowerQuery);
      const filteredSubs = cat.subcategories ? filterCategories(cat.subcategories, query) : [];
      
      if (nameMatches || filteredSubs.length > 0) {
        acc.push({
          ...cat,
          subcategories: filteredSubs.length > 0 ? filteredSubs : cat.subcategories
        });
      }
      
      return acc;
    }, []);
  };

  const filteredCategories = useMemo(() => 
    filterCategories(categories, searchQuery), 
    [categories, searchQuery]
  );

  const handleToggleExpand = (categoryId: string) => {
    setExpandedCategories(prev => {
      const newSet = new Set(prev);
      if (newSet.has(categoryId)) {
        newSet.delete(categoryId);
      } else {
        newSet.add(categoryId);
      }
      return newSet;
    });
  };

  const findCategory = (cats: CategoryNode[], targetId: string): CategoryNode | null => {
    for (const c of cats) {
      if (c.id === targetId) return c;
      if (c.subcategories) {
        const found = findCategory(c.subcategories, targetId);
        if (found) return found;
      }
    }
    return null;
  };

  const handleSelectCategory = (category: CategoryNode | null) => {
    if (category === null) {
      onSelectCategory(null);
      setBreadcrumb([]);
    } else {
      onSelectCategory(category.id);
      
      // Build breadcrumb
      const buildBreadcrumb = (cat: CategoryNode): Array<{id: string, name: string}> => {
        const crumbs: Array<{id: string, name: string}> = [{ id: cat.id, name: cat.name }];
        
        if (cat.parent_category_id) {
          const parent = findCategory(categories, cat.parent_category_id);
          if (parent) {
            crumbs.unshift(...buildBreadcrumb(parent));
          }
        }
        
        return crumbs;
      };
      
      setBreadcrumb(buildBreadcrumb(category));
      
      // Auto-expand parent categories
      if (category.parent_category_id) {
        setExpandedCategories(prev => new Set([...prev, category.parent_category_id!]));
      }
    }
    
    // Close sidebar after selection for better UX
    onClose();
  };

  const handleBreadcrumbClick = (crumbId: string | null) => {
    if (crumbId === null) {
      handleSelectCategory(null);
    } else {
      const cat = findCategory(categories, crumbId);
      if (cat) handleSelectCategory(cat);
    }
  };

  return (
    <Sheet open={isOpen} onOpenChange={onClose}>
      <SheetContent
        side="left"
        className="w-80 sm:w-96 bg-background flex flex-col overflow-hidden p-0 border-r"
        onOpenAutoFocus={(e) => e.preventDefault()}
      >
        {/* Header with breadcrumb */}
        <div className="flex-shrink-0 border-b bg-muted/30">
          {breadcrumb.length > 0 ? (
            <div className="px-4 py-3 flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleBreadcrumbClick(breadcrumb.length > 1 ? breadcrumb[breadcrumb.length - 2].id : null)}
                className={cn(
                  "p-1.5 -ml-1.5 rounded-lg transition-all duration-200",
                  "text-muted-foreground hover:text-foreground hover:bg-muted",
                  "active:scale-95"
                )}
                aria-label="Voltar"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <div className="flex-1 min-w-0">
                <p className="text-xs text-muted-foreground truncate">
                  {breadcrumb.slice(0, -1).map(c => c.name).join(" › ") || "Categorias"}
                </p>
                <p className="text-sm font-medium text-foreground truncate">
                  {breadcrumb[breadcrumb.length - 1]?.name}
                </p>
              </div>
            </div>
          ) : (
            <div className="px-4 py-3">
              <p className="text-sm font-medium text-foreground">Categorias</p>
            </div>
          )}
        </div>

        {/* Search input */}
        <div className="flex-shrink-0 px-4 py-2 border-b">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
            <Input
              type="text"
              placeholder="Buscar categoria..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 pr-8 h-9 text-sm bg-muted/50 border-0 focus-visible:ring-1"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className={cn(
                  "absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-md",
                  "text-muted-foreground hover:text-foreground hover:bg-muted",
                  "transition-all duration-200"
                )}
                aria-label="Limpar busca"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Scrollable content */}
        <div className="flex-1 overflow-y-auto scroll-smooth">
          {/* Categories section */}
          <div className="py-2">
            {/* All categories button - hide when searching */}
            {!searchQuery && (
              <>
                <button
                  type="button"
                  onClick={() => handleSelectCategory(null)}
                  className={cn(
                    "w-full flex items-center py-2.5 px-5 text-left transition-all duration-200 relative",
                    "active:scale-[0.995] touch-manipulation",
                    selectedCategory === null
                      ? "bg-muted font-medium text-foreground"
                      : "hover:bg-muted/50 text-muted-foreground hover:text-foreground"
                  )}
                >
                  {/* Selection indicator */}
                  <div 
                    className={cn(
                      "absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-6 rounded-r-full transition-all duration-200",
                      selectedCategory === null ? "opacity-100" : "opacity-0"
                    )}
                    style={{ backgroundColor: primaryColor }}
                  />
                  <span className="text-sm">Todas as Categorias</span>
                </button>

                <div className="h-px bg-border mx-4 my-2" />
              </>
            )}

            {/* Category tree */}
            <div className="space-y-0.5">
              {filteredCategories.length > 0 ? (
                filteredCategories.map((category) => (
                  <CategoryItem
                    key={category.id}
                    category={category}
                    level={0}
                    selectedCategory={selectedCategory}
                    expandedCategories={expandedCategories}
                    primaryColor={primaryColor}
                    onSelect={handleSelectCategory}
                    onToggleExpand={handleToggleExpand}
                    searchQuery={searchQuery}
                  />
                ))
              ) : searchQuery ? (
                <div className="px-5 py-8 text-center">
                  <p className="text-sm text-muted-foreground">
                    Nenhuma categoria encontrada
                  </p>
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="mt-2 text-xs text-primary hover:underline"
                  >
                    Limpar busca
                  </button>
                </div>
              ) : null}
            </div>
          </div>

          {/* Gender filter section (conditional) */}
          {store?.enable_gender_filter && (
            <div className="border-t">
              <div className="px-5 py-4">
                <h4 className="font-medium text-foreground mb-3 text-xs uppercase tracking-wider">
                  Gênero
                </h4>

                <div className="space-y-2.5">
                  {["Masculino", "Feminino", "Unissex"].map((gender) => (
                    <label
                      key={gender}
                      className={cn(
                        "flex items-center gap-3 cursor-pointer group py-1 rounded-md",
                        "transition-colors duration-200"
                      )}
                      htmlFor={`gender-${gender}`}
                    >
                      <Checkbox
                        id={`gender-${gender}`}
                        checked={genderFilters.includes(gender)}
                        onCheckedChange={() => onToggleGender(gender)}
                        className="h-4 w-4 transition-all duration-200"
                        style={{
                          borderColor: genderFilters.includes(gender) ? primaryColor : undefined
                        }}
                      />
                      <span className="text-sm text-muted-foreground group-hover:text-foreground transition-colors duration-200">
                        {gender}
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* About us link */}
          <div className="border-t mt-auto">
            <button
              type="button"
              className={cn(
                "w-full px-5 py-4 text-left text-sm transition-all duration-200",
                "text-muted-foreground hover:text-foreground hover:bg-muted/50",
                "active:scale-[0.995]"
              )}
              onClick={() => {
                navigate(`/store/${slug}/about`);
                onClose();
              }}
            >
              Sobre Nós
            </button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
};
