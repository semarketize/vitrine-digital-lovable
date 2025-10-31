import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Package, Info } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";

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
  const primaryColor = store?.primary_color || "#1e40af";

  return (
    <Sheet open={isOpen} onOpenChange={onClose}>
      <SheetContent
        side="left"
        className="w-80 sm:w-96 bg-white/95 backdrop-blur-xl border-r border-slate-200/50 flex flex-col overflow-hidden"
      >
        <SheetHeader className="border-b border-slate-200/50 pb-4 mb-6 flex-shrink-0">
          <SheetTitle className="text-left">
            <div className="flex flex-col items-start gap-2">
              {/* Logo */}
              {store?.logo_url ? (
                <div className="w-12 h-12 rounded-full overflow-hidden bg-white ring-1 ring-slate-200">
                  <img
                    src={store.logo_url}
                    alt={store?.name}
                    className="w-full h-full object-cover"
                  />
                </div>
              ) : (
                <div
                  className="w-12 h-12 rounded-full flex items-center justify-center text-white font-bold text-lg"
                  style={{ backgroundColor: primaryColor }}
                >
                  {store?.name?.[0]?.toUpperCase() || "L"}
                </div>
              )}

              <div>
                <h3 className="font-bold text-slate-900 text-lg">
                  {store?.name || "Loja"}
                </h3>
                <p className="text-sm text-slate-700 font-medium">Navegue pelas categorias</p>
              </div>
            </div>
          </SheetTitle>
        </SheetHeader>

        {/* Scrollable content */}
        <div className="flex-1 overflow-y-auto space-y-6 pr-2">
          {/* Categories section */}
          <div>
            <h4 className="font-semibold text-slate-900 mb-3 text-sm uppercase tracking-wide">
              Categorias
            </h4>

            <div className="space-y-2">
              {/* All categories button */}
              <Button
                variant={selectedCategory === null ? "default" : "ghost"}
                onClick={() => onSelectCategory(null)}
                className={`w-full justify-start text-left h-11 px-4 rounded-xl transition-all duration-200 ${
                  selectedCategory === null
                    ? "text-white hover:opacity-90"
                    : "hover:bg-slate-50 text-slate-700"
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
                  className={`w-full justify-start text-left h-11 px-4 rounded-xl transition-all duration-200 ${
                    selectedCategory === category.id
                      ? "text-white hover:opacity-90"
                      : "hover:bg-slate-50 text-slate-700"
                  }`}
                  style={
                    selectedCategory === category.id
                      ? { backgroundColor: primaryColor }
                      : {}
                  }
                >
                  <div className="w-2 h-2 bg-blue-500 rounded-full mr-3 flex-shrink-0" />
                  <span className="truncate">{category.name}</span>
                </Button>
              ))}
            </div>
          </div>

          {/* Gender filter section (conditional) */}
          {store?.enable_gender_filter && (
            <div className="pt-4 border-t border-slate-200/50">
              <h4 className="font-semibold text-slate-900 mb-3 text-sm uppercase tracking-wide">
                Gênero
              </h4>

              <div className="space-y-2">
                {["Masculino", "Feminino", "Unissex"].map((gender) => (
                  <div
                    key={gender}
                    className="flex items-center px-4 h-11 rounded-xl hover:bg-slate-50 transition-all duration-200 cursor-pointer"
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
          )}

          {/* About us button */}
          <div className="pt-4 border-t border-slate-200/50">
            <Button
              variant="outline"
              className="w-full justify-start text-left h-12 px-4 rounded-xl border-slate-200 bg-slate-50 hover:bg-slate-100 hover:border-slate-300 transition-all duration-200"
              onClick={() => {
                // Future: Open about dialog
                console.log("About us clicked");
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
