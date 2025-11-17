import { useState, Fragment } from "react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Package, Info, ChevronRight, ChevronDown } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { useNavigate, useParams } from "react-router-dom";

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

  const handleToggleExpand = (categoryId: string, e: React.MouseEvent) => {
    e.stopPropagation();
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

  const handleSelectCategory = (category: CategoryNode | null) => {
    if (category === null) {
      onSelectCategory(null);
      setBreadcrumb([]);
    } else {
      onSelectCategory(category.id);
      
      // Build breadcrumb
      const buildBreadcrumb = (cat: CategoryNode): Array<{id: string, name: string}> => {
        const crumbs: Array<{id: string, name: string}> = [{ id: cat.id, name: cat.name }];
        
        // Find parent recursively
        const findParent = (categories: CategoryNode[], targetId: string): CategoryNode | null => {
          for (const c of categories) {
            if (c.id === targetId) return c;
            if (c.subcategories) {
              const found = findParent(c.subcategories, targetId);
              if (found) return found;
            }
          }
          return null;
        };

        if (cat.parent_category_id) {
          const parent = findParent(categories, cat.parent_category_id);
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
  };

  const renderCategory = (category: CategoryNode, level = 0): JSX.Element => {
    const hasSubcategories = category.subcategories && category.subcategories.length > 0;
    const isExpanded = expandedCategories.has(category.id);
    const isSelected = selectedCategory === category.id;

    return (
      <div key={category.id} className={level > 0 ? "ml-4" : ""}>
        <Button
          variant={isSelected ? "default" : "ghost"}
          onClick={() => handleSelectCategory(category)}
          className={`w-full justify-start text-left h-12 px-4 rounded-lg font-medium transition-all duration-200 ${
            isSelected
              ? "text-white hover:opacity-90 shadow-sm"
              : "hover:bg-slate-100 text-slate-800 hover:text-slate-900"
          }`}
          style={
            isSelected
              ? { backgroundColor: primaryColor }
              : {}
          }
        >
          {level > 0 && (
            <span className="text-slate-400 mr-2 flex-shrink-0">└</span>
          )}
          <div 
            className="w-2 h-2 rounded-full mr-3 flex-shrink-0"
            style={{ 
              backgroundColor: isSelected ? 'white' : primaryColor 
            }}
          />
          <span className="truncate flex-1">{category.name}</span>
          {hasSubcategories && (
            <button
              onClick={(e) => handleToggleExpand(category.id, e)}
              className="ml-2 p-1 hover:bg-white/20 rounded transition-colors"
            >
              {isExpanded ? (
                <ChevronDown className="w-4 h-4" />
              ) : (
                <ChevronRight className="w-4 h-4" />
              )}
            </button>
          )}
        </Button>
        
        {/* Subcategories */}
        {hasSubcategories && isExpanded && (
          <div className="mt-1 space-y-1">
            {category.subcategories!.map(sub => renderCategory(sub, level + 1))}
          </div>
        )}
      </div>
    );
  };

  return (
    <Sheet open={isOpen} onOpenChange={onClose}>
      <SheetContent
        side="left"
        className="w-80 sm:w-96 bg-white border-r border-slate-200 flex flex-col overflow-hidden"
      >
        <SheetHeader className="border-b border-slate-100 pb-6 mb-4 flex-shrink-0">
          <SheetTitle className="text-left">
            <div className="flex items-center gap-3">
              {/* Logo */}
              {store?.logo_url ? (
                <div className="w-14 h-14 rounded-lg overflow-hidden bg-white ring-1 ring-slate-200 flex-shrink-0">
                  <img
                    src={store.logo_url}
                    alt={store?.name}
                    className="w-full h-full object-cover"
                  />
                </div>
              ) : (
                <div
                  className="w-14 h-14 rounded-lg flex items-center justify-center text-white font-bold text-xl flex-shrink-0"
                  style={{ backgroundColor: primaryColor }}
                >
                  {store?.name?.[0]?.toUpperCase() || "L"}
                </div>
              )}

              <div className="min-w-0">
                <h3 className="font-bold text-slate-900 text-base truncate">
                  {store?.name || "Loja"}
                </h3>
                <p className="text-xs text-slate-600 mt-0.5">Categorias</p>
              </div>
            </div>
          </SheetTitle>
        </SheetHeader>

        {/* Scrollable content */}
        <div className="flex-1 overflow-y-auto space-y-6 pr-2">
          {/* Breadcrumb navigation */}
          {breadcrumb.length > 0 && (
            <div className="flex items-center gap-2 text-sm flex-wrap px-1">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleSelectCategory(null)}
                className="h-8 px-2 text-xs hover:bg-slate-100"
              >
                Todas
              </Button>
              {breadcrumb.map((crumb, index) => (
                <Fragment key={crumb.id}>
                  <ChevronRight className="w-3 h-3 text-slate-400" />
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      // Find and select this category
                      const findCat = (cats: CategoryNode[]): CategoryNode | null => {
                        for (const c of cats) {
                          if (c.id === crumb.id) return c;
                          if (c.subcategories) {
                            const found = findCat(c.subcategories);
                            if (found) return found;
                          }
                        }
                        return null;
                      };
                      const cat = findCat(categories);
                      if (cat) handleSelectCategory(cat);
                    }}
                    className={`h-8 px-2 text-xs ${
                      index === breadcrumb.length - 1 
                        ? "font-semibold" 
                        : "hover:bg-slate-100"
                    }`}
                  >
                    {crumb.name}
                  </Button>
                </Fragment>
              ))}
            </div>
          )}

          {/* Categories section */}
          <div>
            <div className="space-y-1">
              {/* All categories button */}
              <Button
                variant={selectedCategory === null ? "default" : "ghost"}
                onClick={() => handleSelectCategory(null)}
                className={`w-full justify-start text-left h-12 px-4 rounded-lg font-medium transition-all duration-200 ${
                  selectedCategory === null
                    ? "text-white hover:opacity-90 shadow-sm"
                    : "hover:bg-slate-100 text-slate-800 hover:text-slate-900"
                }`}
                style={
                  selectedCategory === null
                    ? { backgroundColor: primaryColor }
                    : {}
                }
              >
                <Package className="w-4 h-4 mr-3 flex-shrink-0" />
                <span>Todas as Categorias</span>
              </Button>

              {/* Category tree */}
              {categories.map((category) => renderCategory(category))}
            </div>
          </div>

          {/* Gender filter section (conditional) */}
          {store?.enable_gender_filter && (
            <div className="pt-4 border-t border-slate-100">
              <h4 className="font-semibold text-slate-900 mb-3 text-xs uppercase tracking-wider px-1">
                Filtrar por Gênero
              </h4>

              <div className="space-y-1">
                {["Masculino", "Feminino", "Unissex"].map((gender) => (
                  <div
                    key={gender}
                    className="flex items-center px-4 h-11 rounded-lg hover:bg-slate-100 transition-all duration-200 cursor-pointer"
                    onClick={() => onToggleGender(gender)}
                  >
                    <Checkbox
                      id={`gender-${gender}`}
                      checked={genderFilters.includes(gender)}
                      onCheckedChange={() => onToggleGender(gender)}
                      className="h-4 w-4"
                    />
                    <Label
                      htmlFor={`gender-${gender}`}
                      className="ml-3 text-sm text-slate-800 font-medium cursor-pointer flex-1"
                    >
                      {gender}
                    </Label>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* About us button */}
          <div className="pt-4 border-t border-slate-100">
            <Button
              variant="outline"
              className="w-full justify-start text-left h-12 px-4 rounded-lg border-slate-200 bg-white hover:bg-slate-50 hover:border-slate-300 transition-all duration-200"
              onClick={() => {
                navigate(`/store/${slug}/about`);
                onClose();
              }}
            >
              <Info className="w-5 h-5 mr-3 flex-shrink-0 text-slate-600" />
              <span className="text-slate-800 font-semibold">Sobre Nós</span>
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
};
