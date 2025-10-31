import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Package, Info } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { useNavigate, useParams } from "react-router-dom";

interface CategorySidebarProps {
  isOpen: boolean;
  onClose: () => void;
  store: any;
  categories: any[];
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
          {/* Categories section */}
          <div>
            <div className="space-y-1">
              {/* All categories button */}
              <Button
                variant={selectedCategory === null ? "default" : "ghost"}
                onClick={() => onSelectCategory(null)}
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

              {/* Category list */}
              {categories.map((category) => (
                <Button
                  key={category.id}
                  variant={selectedCategory === category.id ? "default" : "ghost"}
                  onClick={() => onSelectCategory(category.id)}
                  className={`w-full justify-start text-left h-12 px-4 rounded-lg font-medium transition-all duration-200 ${
                    selectedCategory === category.id
                      ? "text-white hover:opacity-90 shadow-sm"
                      : "hover:bg-slate-100 text-slate-800 hover:text-slate-900"
                  }`}
                  style={
                    selectedCategory === category.id
                      ? { backgroundColor: primaryColor }
                      : {}
                  }
                >
                  <div 
                    className="w-2 h-2 rounded-full mr-3 flex-shrink-0"
                    style={{ 
                      backgroundColor: selectedCategory === category.id ? 'white' : primaryColor 
                    }}
                  />
                  <span className="truncate">{category.name}</span>
                </Button>
              ))}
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
