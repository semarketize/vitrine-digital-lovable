import { useState, useEffect, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { X, Plus, FolderTree, ChevronRight } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

interface Category {
  id: string;
  name: string;
  parent_category_id: string | null;
  level: number;
  order_position: number;
}

interface CategoryWithChildren extends Category {
  children: CategoryWithChildren[];
}

interface ProductCategorySelectorProps {
  storeId: string;
  selectedCategories: { id: string; isPrimary: boolean }[];
  onCategoriesChange: (categories: { id: string; isPrimary: boolean }[]) => void;
}

export const ProductCategorySelector = ({
  storeId,
  selectedCategories,
  onCategoriesChange,
}: ProductCategorySelectorProps) => {
  const [primaryCategoryId, setPrimaryCategoryId] = useState<string>("");
  const [selectedSubcategoryId, setSelectedSubcategoryId] = useState<string>("");
  const [showAdditional, setShowAdditional] = useState(false);

  // Fetch all categories for the store
  const { data: categories = [] } = useQuery({
    queryKey: ["product-categories", storeId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("product_categories")
        .select("*")
        .eq("store_id", storeId)
        .order("order_position");
      if (error) throw error;
      return data as Category[];
    },
    enabled: !!storeId,
  });

  // Build category tree
  const categoryTree = useMemo(() => {
    const buildTree = (parentId: string | null, level: number): CategoryWithChildren[] => {
      return categories
        .filter((c) => c.parent_category_id === parentId && c.level === level)
        .map((c) => ({
          ...c,
          children: buildTree(c.id, level + 1),
        }));
    };
    return buildTree(null, 0);
  }, [categories]);

  // Get root categories (level 0)
  const rootCategories = useMemo(() => {
    return categories.filter((c) => c.level === 0 || c.parent_category_id === null);
  }, [categories]);

  // Get subcategories for selected primary
  const subcategories = useMemo(() => {
    if (!primaryCategoryId) return [];
    return categories.filter((c) => c.parent_category_id === primaryCategoryId);
  }, [categories, primaryCategoryId]);

  // Get sub-subcategories for selected subcategory
  const subSubcategories = useMemo(() => {
    if (!selectedSubcategoryId) return [];
    return categories.filter((c) => c.parent_category_id === selectedSubcategoryId);
  }, [categories, selectedSubcategoryId]);

  // Sync internal state with selected categories
  useEffect(() => {
    const primary = selectedCategories.find((c) => c.isPrimary);
    if (primary) {
      const cat = categories.find((c) => c.id === primary.id);
      if (cat) {
        // Find root parent
        if (cat.level === 0) {
          setPrimaryCategoryId(cat.id);
          setSelectedSubcategoryId("");
        } else if (cat.level === 1) {
          setPrimaryCategoryId(cat.parent_category_id || "");
          setSelectedSubcategoryId(cat.id);
        } else if (cat.level === 2) {
          // Find parent of parent
          const parent = categories.find((c) => c.id === cat.parent_category_id);
          if (parent) {
            setPrimaryCategoryId(parent.parent_category_id || "");
            setSelectedSubcategoryId(cat.parent_category_id || "");
          }
        }
      }
    }
  }, [selectedCategories, categories]);

  const handlePrimaryChange = (categoryId: string) => {
    setPrimaryCategoryId(categoryId);
    setSelectedSubcategoryId("");
    
    // Update selected categories - keep non-primary, set new primary
    const newCategories = selectedCategories.filter((c) => !c.isPrimary);
    if (categoryId) {
      newCategories.push({ id: categoryId, isPrimary: true });
    }
    onCategoriesChange(newCategories);
  };

  const handleSubcategoryChange = (subcategoryId: string) => {
    const actualId = subcategoryId === "__none__" ? "" : subcategoryId;
    setSelectedSubcategoryId(actualId);
    
    // Update primary category to this subcategory
    const newCategories = selectedCategories.filter((c) => !c.isPrimary);
    if (actualId) {
      newCategories.push({ id: actualId, isPrimary: true });
    } else if (primaryCategoryId) {
      newCategories.push({ id: primaryCategoryId, isPrimary: true });
    }
    onCategoriesChange(newCategories);
  };

  const handleSubSubcategoryChange = (subSubcategoryId: string) => {
    const actualId = subSubcategoryId === "__none__" ? "" : subSubcategoryId;
    // Update primary category to this sub-subcategory
    const newCategories = selectedCategories.filter((c) => !c.isPrimary);
    if (actualId) {
      newCategories.push({ id: actualId, isPrimary: true });
    } else if (selectedSubcategoryId) {
      newCategories.push({ id: selectedSubcategoryId, isPrimary: true });
    } else if (primaryCategoryId) {
      newCategories.push({ id: primaryCategoryId, isPrimary: true });
    }
    onCategoriesChange(newCategories);
  };

  const handleAddAdditionalCategory = (categoryId: string) => {
    if (!categoryId || selectedCategories.some((c) => c.id === categoryId)) return;
    
    onCategoriesChange([...selectedCategories, { id: categoryId, isPrimary: false }]);
  };

  const handleRemoveAdditionalCategory = (categoryId: string) => {
    onCategoriesChange(selectedCategories.filter((c) => c.id !== categoryId || c.isPrimary));
  };

  const additionalCategories = selectedCategories.filter((c) => !c.isPrimary);
  const availableForAdditional = categories.filter(
    (c) => !selectedCategories.some((sc) => sc.id === c.id)
  );

  const getCategoryName = (categoryId: string) => {
    return categories.find((c) => c.id === categoryId)?.name || "";
  };

  const getCategoryPath = (categoryId: string): string => {
    const cat = categories.find((c) => c.id === categoryId);
    if (!cat) return "";
    
    const path: string[] = [cat.name];
    let current = cat;
    
    while (current.parent_category_id) {
      const parent = categories.find((c) => c.id === current.parent_category_id);
      if (parent) {
        path.unshift(parent.name);
        current = parent;
      } else {
        break;
      }
    }
    
    return path.join(" → ");
  };

  return (
    <Card className="p-5 space-y-5 bg-gradient-to-br from-muted/40 to-muted/20 border shadow-sm">
      {/* Header */}
      <div className="flex items-center gap-2.5 pb-3 border-b border-border/50">
        <div className="p-2 rounded-lg bg-primary/10">
          <FolderTree className="h-4 w-4 text-primary" />
        </div>
        <div>
          <h4 className="text-sm font-semibold text-foreground">Categorias do Produto</h4>
          <p className="text-xs text-muted-foreground">Organize seu produto nas categorias certas</p>
        </div>
      </div>

      {/* Primary Category Selection */}
      <div className="space-y-4">
        <div className="flex items-center gap-2 mb-2">
          <div className="h-2 w-2 rounded-full bg-primary" />
          <Label className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Categoria Principal
          </Label>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {/* Root Category */}
          <div className="space-y-2">
            <Label className="text-xs text-muted-foreground flex items-center gap-1">
              <span className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-primary/20 text-primary text-[10px] font-bold">1</span>
              Categoria
            </Label>
            <Select value={primaryCategoryId} onValueChange={handlePrimaryChange}>
              <SelectTrigger className="bg-background border-border/60 hover:border-primary/50 transition-colors">
                <SelectValue placeholder="Selecione..." />
              </SelectTrigger>
              <SelectContent>
                {rootCategories.map((category) => (
                  <SelectItem key={category.id} value={category.id}>
                    {category.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Subcategory (if available) */}
          {subcategories.length > 0 && (
            <div className="space-y-2">
              <Label className="text-xs text-muted-foreground flex items-center gap-1">
                <span className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-primary/20 text-primary text-[10px] font-bold">2</span>
                Subcategoria
              </Label>
              <Select value={selectedSubcategoryId} onValueChange={handleSubcategoryChange}>
                <SelectTrigger className="bg-background border-border/60 hover:border-primary/50 transition-colors">
                  <SelectValue placeholder="Opcional..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">Nenhuma</SelectItem>
                  {subcategories.map((category) => (
                    <SelectItem key={category.id} value={category.id}>
                      {category.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {/* Sub-subcategory (if available) */}
          {subSubcategories.length > 0 && (
            <div className="space-y-2">
              <Label className="text-xs text-muted-foreground flex items-center gap-1">
                <span className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-primary/20 text-primary text-[10px] font-bold">3</span>
                Sub-subcategoria
              </Label>
              <Select onValueChange={handleSubSubcategoryChange}>
                <SelectTrigger className="bg-background border-border/60 hover:border-primary/50 transition-colors">
                  <SelectValue placeholder="Opcional..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">Nenhuma</SelectItem>
                  {subSubcategories.map((category) => (
                    <SelectItem key={category.id} value={category.id}>
                      {category.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
        </div>

        {/* Current Selection Preview */}
        {selectedCategories.find((c) => c.isPrimary) && (
          <div className="flex items-center gap-2 p-3 rounded-lg bg-primary/5 border border-primary/20">
            <ChevronRight className="h-4 w-4 text-primary" />
            <span className="text-xs text-muted-foreground">Selecionada:</span>
            <Badge className="font-medium bg-primary/10 text-primary border-0 hover:bg-primary/20">
              {getCategoryPath(selectedCategories.find((c) => c.isPrimary)!.id)}
            </Badge>
          </div>
        )}
      </div>

      {/* Divider */}
      <div className="relative">
        <div className="absolute inset-0 flex items-center">
          <span className="w-full border-t border-border/50" />
        </div>
        <div className="relative flex justify-center text-xs">
          <span className="bg-card px-2 text-muted-foreground">Categorias extras</span>
        </div>
      </div>

      {/* Additional Categories */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="h-2 w-2 rounded-full bg-muted-foreground/50" />
            <Label className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Categorias Adicionais
            </Label>
          </div>
          {!showAdditional && availableForAdditional.length > 0 && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setShowAdditional(true)}
              className="h-7 text-xs gap-1.5 border-dashed hover:border-primary hover:text-primary"
            >
              <Plus className="h-3 w-3" />
              Adicionar
            </Button>
          )}
        </div>

        {/* Additional category selector */}
        {showAdditional && (
          <div className="flex gap-2 p-3 rounded-lg bg-muted/50 border border-dashed">
            <Select onValueChange={(value) => {
              handleAddAdditionalCategory(value);
              if (availableForAdditional.length <= 1) {
                setShowAdditional(false);
              }
            }}>
              <SelectTrigger className="bg-background flex-1">
                <SelectValue placeholder="Selecione uma categoria adicional" />
              </SelectTrigger>
              <SelectContent>
                {availableForAdditional.map((category) => (
                  <SelectItem key={category.id} value={category.id}>
                    <span className="flex items-center gap-2">
                      {getCategoryPath(category.id)}
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => setShowAdditional(false)}
              className="h-10 w-10 hover:bg-destructive/10 hover:text-destructive"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        )}

        {/* Display selected additional categories */}
        {additionalCategories.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {additionalCategories.map((cat) => (
              <Badge
                key={cat.id}
                variant="outline"
                className="gap-1.5 pl-2.5 pr-1 py-1.5 bg-background hover:bg-muted/50 transition-colors"
              >
                {getCategoryPath(cat.id)}
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => handleRemoveAdditionalCategory(cat.id)}
                  className="h-4 w-4 p-0 hover:bg-destructive/20 hover:text-destructive rounded-full"
                >
                  <X className="h-3 w-3" />
                </Button>
              </Badge>
            ))}
          </div>
        )}

        {additionalCategories.length === 0 && !showAdditional && (
          <p className="text-xs text-muted-foreground italic pl-4">
            Adicione outras categorias para este produto aparecer em mais buscas
          </p>
        )}
      </div>
    </Card>
  );
};
