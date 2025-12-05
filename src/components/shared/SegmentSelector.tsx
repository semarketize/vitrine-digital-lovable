import { useState, useEffect, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { icons } from "lucide-react";

interface MarketplaceCategory {
  id: string;
  name: string;
  label: string;
  slug: string;
  icon: string;
  color: string;
  image_url: string | null;
  display_type: string;
  level: number;
  parent_category_id: string | null;
  is_active: boolean;
}

interface SegmentSelectorProps {
  value?: string;
  onChange: (value: string) => void;
  required?: boolean;
  disabled?: boolean;
  showLabels?: boolean;
}

export function SegmentSelector({
  value,
  onChange,
  required = false,
  disabled = false,
  showLabels = true,
}: SegmentSelectorProps) {
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>("");
  const [selectedSubcategoryId, setSelectedSubcategoryId] = useState<string>("");

  // Fetch all active marketplace categories
  const { data: categories = [], isLoading } = useQuery({
    queryKey: ["marketplace-categories-selector"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("marketplace_categories")
        .select("*")
        .eq("is_active", true)
        .order("order_position", { ascending: true });

      if (error) throw error;
      return data as MarketplaceCategory[];
    },
    staleTime: 1000 * 60 * 5, // 5 minutes cache
  });

  // Separate root categories and subcategories
  const rootCategories = useMemo(() => {
    return categories.filter((c) => c.level === 0 && c.name !== "all");
  }, [categories]);

  const subcategories = useMemo(() => {
    if (!selectedCategoryId) return [];
    return categories.filter((c) => c.parent_category_id === selectedCategoryId);
  }, [categories, selectedCategoryId]);

  // Initialize selection based on value prop
  useEffect(() => {
    if (!value || categories.length === 0) return;

    // Find category that matches value
    const matchedCategory = categories.find((c) => c.name === value);

    if (matchedCategory) {
      if (matchedCategory.level === 0) {
        // Value is a root category
        setSelectedCategoryId(matchedCategory.id);
        setSelectedSubcategoryId("");
      } else {
        // Value is a subcategory - set both parent and subcategory
        setSelectedSubcategoryId(matchedCategory.id);
        if (matchedCategory.parent_category_id) {
          setSelectedCategoryId(matchedCategory.parent_category_id);
        }
      }
    }
  }, [value, categories]);

  const handleCategoryChange = (categoryId: string) => {
    setSelectedCategoryId(categoryId);
    setSelectedSubcategoryId("");

    // Find category and update value
    const category = categories.find((c) => c.id === categoryId);
    if (category) {
      // Check if this category has subcategories
      const hasSubcategories = categories.some(
        (c) => c.parent_category_id === categoryId
      );
      
      // If no subcategories, set the category name as value
      if (!hasSubcategories) {
        onChange(category.name);
      } else {
        // Clear value until subcategory is selected
        onChange("");
      }
    }
  };

  const handleSubcategoryChange = (subcategoryId: string) => {
    setSelectedSubcategoryId(subcategoryId);

    // Find subcategory and set its name as value
    const subcategory = categories.find((c) => c.id === subcategoryId);
    if (subcategory) {
      onChange(subcategory.name);
    }
  };

  // Render icon component
  const renderIcon = (category: MarketplaceCategory) => {
    if (category.display_type === "image" && category.image_url) {
      return (
        <img
          src={category.image_url}
          alt={category.label}
          className="w-4 h-4 rounded-full object-cover"
        />
      );
    }

    const IconComponent = icons[category.icon as keyof typeof icons];
    if (IconComponent) {
      return (
        <IconComponent
          className="w-4 h-4"
          style={{ color: category.color }}
        />
      );
    }

    return null;
  };

  if (isLoading) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
      {/* Main Category Select */}
      <div className="space-y-1.5">
        {showLabels && <Label>Categoria {required && "*"}</Label>}
        <Select
          value={selectedCategoryId}
          onValueChange={handleCategoryChange}
          disabled={disabled}
        >
          <SelectTrigger className="h-10">
            <SelectValue placeholder="Selecione a categoria" />
          </SelectTrigger>
          <SelectContent>
            {rootCategories.map((category) => (
              <SelectItem key={category.id} value={category.id}>
                <span className="flex items-center gap-2">
                  {renderIcon(category)}
                  {category.label}
                </span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Subcategory Select - only show if category has subcategories */}
      <div className="space-y-1.5">
        {showLabels && <Label>Subcategoria {subcategories.length > 0 && required && "*"}</Label>}
        <Select
          value={selectedSubcategoryId}
          onValueChange={handleSubcategoryChange}
          disabled={disabled || subcategories.length === 0}
        >
          <SelectTrigger className="h-10">
            <SelectValue 
              placeholder={
                subcategories.length === 0 
                  ? "Sem subcategorias" 
                  : "Selecione a subcategoria"
              } 
            />
          </SelectTrigger>
          <SelectContent>
            {subcategories.map((subcategory) => (
              <SelectItem key={subcategory.id} value={subcategory.id}>
                <span className="flex items-center gap-2">
                  {renderIcon(subcategory)}
                  {subcategory.label}
                </span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}
