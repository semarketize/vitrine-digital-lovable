import { useState, Fragment } from "react";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { X } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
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
          className={`w-full flex items-center justify-between py-3 text-left transition-all duration-150 relative ${
            isSelected
              ? "bg-slate-50 font-semibold text-slate-900"
              : "hover:bg-slate-50/70 font-normal text-slate-700"
          }`}
          style={{
            paddingLeft: `${24 + level * 20}px`,
            paddingRight: '24px',
            borderLeft: isSelected ? `4px solid ${primaryColor}` : '4px solid transparent'
          }}
        >
          <span className={`flex-1 truncate ${level > 0 ? 'text-sm' : 'text-[15px]'}`}>
            {category.name}
          </span>
          {hasSubcategories && (
            <button
              onClick={(e) => handleToggleExpand(category.id, e)}
              className="ml-2 text-slate-400 hover:text-slate-700 transition-colors"
              aria-label={isExpanded ? "Recolher" : "Expandir"}
            >
              <span className="text-base">{isExpanded ? '−' : '+'}</span>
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
        className="w-80 sm:w-96 bg-white flex flex-col overflow-hidden p-0"
      >
        {/* Custom Header - only close button */}
        <div className="flex items-center justify-end px-4 py-4 flex-shrink-0">
          <button
            onClick={onClose}
            className="p-2 hover:bg-slate-100 rounded-full transition-colors"
            aria-label="Fechar menu"
          >
            <X className="w-5 h-5 text-slate-600" />
          </button>
        </div>

        {/* Scrollable content */}
        <div className="flex-1 overflow-y-auto pt-2">
          {/* Breadcrumb navigation */}
          {breadcrumb.length > 0 && (
            <div className="px-6 py-3 bg-slate-50 border-b border-slate-200 mb-2">
              <div className="flex items-center gap-1.5 text-xs flex-wrap">
                <button
                  onClick={() => handleSelectCategory(null)}
                  className="text-slate-600 hover:text-slate-900 transition-colors font-medium"
                >
                  Início
                </button>
                {breadcrumb.map((crumb, index) => (
                  <Fragment key={crumb.id}>
                    <span className="text-slate-400">/</span>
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
                          : "text-slate-600 hover:text-slate-900 font-medium"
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
          <div className="pb-4">
            {/* All categories button */}
            <button
              onClick={() => handleSelectCategory(null)}
              className={`w-full flex items-center py-3 text-left transition-all duration-150 relative ${
                selectedCategory === null
                  ? "bg-slate-50 font-semibold text-slate-900"
                  : "hover:bg-slate-50/70 font-normal text-slate-700"
              }`}
              style={{
                paddingLeft: '24px',
                paddingRight: '24px',
                borderLeft: selectedCategory === null ? `4px solid ${primaryColor}` : '4px solid transparent'
              }}
            >
              <span className="flex-1">Todas as Categorias</span>
            </button>

            <div className="h-px bg-slate-200 my-4" />

            {/* Category tree */}
            <div>
              {categories.map((category) => renderCategory(category))}
            </div>
          </div>

          {/* Gender filter section (conditional) */}
          {store?.enable_gender_filter && (
            <>
              <div className="h-px bg-slate-200 my-4" />
              <div className="px-6 py-4">
                <h4 className="font-semibold text-slate-900 mb-4 text-sm uppercase tracking-wider">
                  Gênero
                </h4>

                <div className="space-y-3">
                  {["Masculino", "Feminino", "Unissex"].map((gender) => (
                    <label
                      key={gender}
                      className="flex items-center gap-3 cursor-pointer group"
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
                      <span className="text-sm text-slate-700 group-hover:text-slate-900 transition-colors">
                        {gender}
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* About us link */}
          <div className="mt-auto pt-6 pb-8 px-6 border-t border-slate-200">
            <button
              className="text-sm text-slate-600 hover:text-slate-900 transition-colors font-medium"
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
