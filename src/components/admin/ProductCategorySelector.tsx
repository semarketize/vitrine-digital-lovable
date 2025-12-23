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
    setSelectedSubcategoryId(subcategoryId);
    
    // Update primary category to this subcategory
    const newCategories = selectedCategories.filter((c) => !c.isPrimary);
    if (subcategoryId) {
      newCategories.push({ id: subcategoryId, isPrimary: true });
    } else if (primaryCategoryId) {
      newCategories.push({ id: primaryCategoryId, isPrimary: true });
    }
    onCategoriesChange(newCategories);
  };

  const handleSubSubcategoryChange = (subSubcategoryId: string) => {
    // Update primary category to this sub-subcategory
    const newCategories = selectedCategories.filter((c) => !c.isPrimary);
    if (subSubcategoryId) {
      newCategories.push({ id: subSubcategoryId, isPrimary: true });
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
    <Card className="p-4 space-y-4 bg-muted/30 border-dashed">
      <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
        <FolderTree className="h-4 w-4" />
        <span>Categorias do Produto</span>
      </div>

      {/* Primary Category Selection */}
      <div className="space-y-3">
        <div className="flex flex-col md:flex-row gap-3">
          {/* Root Category */}
          <div className="flex-1 space-y-1.5">
            <Label className="text-xs text-muted-foreground">Categoria Principal</Label>
            <Select value={primaryCategoryId} onValueChange={handlePrimaryChange}>
              <SelectTrigger className="bg-background">
                <SelectValue placeholder="Selecione uma categoria" />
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
            <>
              <ChevronRight className="hidden md:block h-4 w-4 text-muted-foreground self-end mb-3" />
              <div className="flex-1 space-y-1.5">
                <Label className="text-xs text-muted-foreground">Subcategoria</Label>
                <Select value={selectedSubcategoryId} onValueChange={handleSubcategoryChange}>
                  <SelectTrigger className="bg-background">
                    <SelectValue placeholder="Selecione (opcional)" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">Nenhuma</SelectItem>
                    {subcategories.map((category) => (
                      <SelectItem key={category.id} value={category.id}>
                        {category.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </>
          )}

          {/* Sub-subcategory (if available) */}
          {subSubcategories.length > 0 && (
            <>
              <ChevronRight className="hidden md:block h-4 w-4 text-muted-foreground self-end mb-3" />
              <div className="flex-1 space-y-1.5">
                <Label className="text-xs text-muted-foreground">Sub-subcategoria</Label>
                <Select onValueChange={handleSubSubcategoryChange}>
                  <SelectTrigger className="bg-background">
                    <SelectValue placeholder="Selecione (opcional)" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">Nenhuma</SelectItem>
                    {subSubcategories.map((category) => (
                      <SelectItem key={category.id} value={category.id}>
                        {category.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </>
          )}
        </div>

        {/* Current Selection Preview */}
        {selectedCategories.find((c) => c.isPrimary) && (
          <div className="flex items-center gap-2 text-sm">
            <span className="text-muted-foreground">Categoria selecionada:</span>
            <Badge variant="secondary" className="font-normal">
              {getCategoryPath(selectedCategories.find((c) => c.isPrimary)!.id)}
            </Badge>
          </div>
        )}
      </div>

      {/* Additional Categories */}
      <div className="space-y-2 pt-2 border-t">
        <div className="flex items-center justify-between">
          <Label className="text-xs text-muted-foreground">Categorias Adicionais</Label>
          {!showAdditional && availableForAdditional.length > 0 && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setShowAdditional(true)}
              className="h-7 text-xs"
            >
              <Plus className="h-3 w-3 mr-1" />
              Adicionar
            </Button>
          )}
        </div>

        {/* Additional category selector */}
        {showAdditional && (
          <div className="flex gap-2">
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
              className="h-10 w-10"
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
                className="gap-1 pl-2 pr-1 py-1"
              >
                {getCategoryPath(cat.id)}
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => handleRemoveAdditionalCategory(cat.id)}
                  className="h-4 w-4 p-0 hover:bg-destructive/20"
                >
                  <X className="h-3 w-3" />
                </Button>
              </Badge>
            ))}
          </div>
        )}

        {additionalCategories.length === 0 && !showAdditional && (
          <p className="text-xs text-muted-foreground">
            Adicione outras categorias para este produto aparecer em mais buscas
          </p>
        )}
      </div>
    </Card>
  );
};
