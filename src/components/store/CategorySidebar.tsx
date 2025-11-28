import { useState, Fragment } from "react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { X } from "lucide-react";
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
      <div key={category.id}>
        <button
          onClick={() => handleSelectCategory(category)}
          className={`w-full flex items-center justify-between py-3.5 text-left transition-all duration-200 relative ${
            isSelected
              ? "bg-slate-50 font-medium text-slate-900"
              : "hover:bg-slate-50/50 font-normal text-slate-700"
          }`}
          style={{
            paddingLeft: `${20 + level * 16}px`,
            paddingRight: '20px',
            borderLeft: isSelected ? `3px solid ${primaryColor}` : '3px solid transparent'
          }}
        >
          <span className={`flex-1 truncate ${level > 0 ? 'text-sm' : 'text-base'}`}>
            {category.name}
          </span>
          {hasSubcategories && (
            <button
              onClick={(e) => handleToggleExpand(category.id, e)}
              className="ml-2 text-slate-400 hover:text-slate-600 transition-colors text-xs"
              aria-label={isExpanded ? "Recolher" : "Expandir"}
            >
              {isExpanded ? '‹' : '›'}
            </button>
          )}
        </button>
        
        {/* Subcategories */}
        {hasSubcategories && isExpanded && (
          <div>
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
        <SheetHeader className="px-6 py-6 border-b border-slate-100 flex-shrink-0">
          <div className="flex items-center justify-between">
            <SheetTitle className="text-left text-xl font-light text-slate-900 tracking-wide">
              Categorias
            </SheetTitle>
            <button
              onClick={onClose}
              className="p-1.5 hover:bg-slate-50 rounded-full transition-colors"
              aria-label="Fechar"
            >
              <X className="w-4 h-4 text-slate-400" strokeWidth={1.5} />
            </button>
          </div>
        </SheetHeader>

        {/* Scrollable content */}
        <div className="flex-1 overflow-y-auto">
          {/* Breadcrumb navigation */}
          {breadcrumb.length > 0 && (
            <div className="px-5 py-3 bg-slate-50/50 border-b border-slate-100">
              <div className="flex items-center gap-1.5 text-xs flex-wrap">
                <button
                  onClick={() => handleSelectCategory(null)}
                  className="text-slate-500 hover:text-slate-900 transition-colors"
                >
                  Todas
                </button>
                {breadcrumb.map((crumb, index) => (
                  <Fragment key={crumb.id}>
                    <span className="text-slate-300">›</span>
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
                          ? "text-slate-900 font-medium" 
                          : "text-slate-500 hover:text-slate-900"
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
          <div className="py-3">
            {/* All categories button */}
            <button
              onClick={() => handleSelectCategory(null)}
              className={`w-full flex items-center py-3.5 text-left transition-all duration-200 relative ${
                selectedCategory === null
                  ? "bg-slate-50 font-medium text-slate-900"
                  : "hover:bg-slate-50/50 font-normal text-slate-700"
              }`}
              style={{
                paddingLeft: '20px',
                paddingRight: '20px',
                borderLeft: selectedCategory === null ? `3px solid ${primaryColor}` : '3px solid transparent'
              }}
            >
              <span className="flex-1 text-base">Todas as Categorias</span>
            </button>

            <div className="h-px bg-slate-100 my-3" />

            {/* Category tree */}
            <div>
              {categories.map((category) => renderCategory(category))}
            </div>
          </div>

          {/* Gender filter section (conditional) */}
          {store?.enable_gender_filter && (
            <>
              <div className="h-px bg-slate-100 my-3" />
              <div className="px-5 py-4">
                <h4 className="font-medium text-slate-900 mb-3 text-sm tracking-wide">
                  Filtrar por Gênero
                </h4>

                <div className="flex flex-wrap gap-3">
                  {["Masculino", "Feminino", "Unissex"].map((gender) => (
                    <label
                      key={gender}
                      className="flex items-center gap-2 cursor-pointer hover:opacity-80 transition-opacity"
                      htmlFor={`gender-${gender}`}
                    >
                      <Checkbox
                        id={`gender-${gender}`}
                        checked={genderFilters.includes(gender)}
                        onCheckedChange={() => onToggleGender(gender)}
                        className="h-4 w-4"
                        style={{
                          borderColor: genderFilters.includes(gender) ? primaryColor : undefined
                        }}
                      />
                      <span className="text-sm text-slate-700">
                        {gender}
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* About us link */}
          <div className="mt-auto pt-4 pb-6 px-5 border-t border-slate-100">
            <button
              className="text-sm text-slate-500 hover:text-slate-900 transition-colors"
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
