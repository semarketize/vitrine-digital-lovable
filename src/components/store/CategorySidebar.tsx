import { useState, Fragment } from "react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { ChevronRight, ChevronDown, X } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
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
      <div key={category.id}>
        <button
          onClick={() => handleSelectCategory(category)}
          className={`w-full flex items-center justify-between px-4 py-3 text-left transition-all duration-200 group ${
            level > 0 ? 'pl-8' : ''
          } ${
            isSelected
              ? "bg-slate-100 text-slate-900 font-medium"
              : "hover:bg-slate-50 text-slate-700"
          }`}
        >
          <span className={`flex-1 truncate ${isSelected ? 'font-semibold' : 'font-normal'}`}>
            {category.name}
          </span>
          {hasSubcategories && (
            <button
              onClick={(e) => handleToggleExpand(category.id, e)}
              className="p-1 hover:bg-slate-200 rounded transition-colors ml-2"
            >
              {isExpanded ? (
                <ChevronDown className="w-4 h-4 text-slate-600" />
              ) : (
                <ChevronRight className="w-4 h-4 text-slate-600" />
              )}
            </button>
          )}
        </button>
        
        {/* Subcategories */}
        {hasSubcategories && isExpanded && (
          <div className="border-l-2 border-slate-200 ml-4">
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
        className="w-80 sm:w-96 bg-white border-r border-slate-200 flex flex-col overflow-hidden p-0"
      >
        <SheetHeader className="px-6 py-5 border-b border-slate-200 flex-shrink-0">
          <div className="flex items-center justify-between">
            <SheetTitle className="text-left text-lg font-bold text-slate-900">
              Categorias
            </SheetTitle>
            <button
              onClick={onClose}
              className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
              aria-label="Fechar"
            >
              <X className="w-5 h-5 text-slate-600" />
            </button>
          </div>
        </SheetHeader>

        {/* Scrollable content */}
        <div className="flex-1 overflow-y-auto">
          {/* Breadcrumb navigation */}
          {breadcrumb.length > 0 && (
            <div className="px-4 py-3 bg-slate-50 border-b border-slate-200">
              <div className="flex items-center gap-1 text-xs flex-wrap">
                <button
                  onClick={() => handleSelectCategory(null)}
                  className="text-slate-600 hover:text-slate-900 hover:underline transition-colors"
                >
                  Todas
                </button>
                {breadcrumb.map((crumb, index) => (
                  <Fragment key={crumb.id}>
                    <ChevronRight className="w-3 h-3 text-slate-400" />
                    <button
                      onClick={() => {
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
                      className={`transition-colors ${
                        index === breadcrumb.length - 1 
                          ? "text-slate-900 font-semibold" 
                          : "text-slate-600 hover:text-slate-900 hover:underline"
                      }`}
                    >
                      {crumb.name}
                    </button>
                  </Fragment>
                ))}
              </div>
            </div>
          )}

          {/* Categories section */}
          <div className="py-2">
            {/* All categories button */}
            <button
              onClick={() => handleSelectCategory(null)}
              className={`w-full flex items-center px-4 py-3 text-left font-medium transition-all duration-200 ${
                selectedCategory === null
                  ? "bg-slate-100 text-slate-900 font-semibold"
                  : "hover:bg-slate-50 text-slate-700"
              }`}
            >
              <span className="flex-1">Todas as Categorias</span>
            </button>

            <Separator className="my-2" />

            {/* Category tree */}
            <div>
              {categories.map((category) => renderCategory(category))}
            </div>
          </div>

          {/* Gender filter section (conditional) */}
          {store?.enable_gender_filter && (
            <>
              <Separator className="my-2" />
              <div className="px-4 py-3">
                <h4 className="font-semibold text-slate-900 mb-3 text-sm">
                  Filtrar por Gênero
                </h4>

                <div className="space-y-2">
                  {["Masculino", "Feminino", "Unissex"].map((gender) => (
                    <div
                      key={gender}
                      className="flex items-center py-2 hover:bg-slate-50 px-2 rounded transition-colors cursor-pointer"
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
                        className="ml-3 text-sm text-slate-700 cursor-pointer flex-1"
                      >
                        {gender}
                      </Label>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* About us button */}
          <Separator className="my-2" />
          <div className="px-4 py-3">
            <button
              className="w-full text-left px-4 py-3 text-sm text-slate-700 hover:bg-slate-50 rounded-lg transition-colors font-medium"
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
