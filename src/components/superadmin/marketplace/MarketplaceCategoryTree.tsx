import { useMemo } from "react";
import { MarketplaceCategoryTreeItem, CategoryTreeNode } from "./MarketplaceCategoryTreeItem";
import { Skeleton } from "@/components/ui/skeleton";

interface MarketplaceCategoryTreeProps {
  categories: CategoryTreeNode[];
  isLoading?: boolean;
  onEdit: (category: CategoryTreeNode) => void;
  onDelete: (category: CategoryTreeNode) => void;
  onAddSubcategory: (parentCategory: CategoryTreeNode) => void;
}

// Build tree structure from flat category list
export function buildCategoryTree(categories: CategoryTreeNode[]): CategoryTreeNode[] {
  const categoryMap = new Map<string, CategoryTreeNode>();
  const rootCategories: CategoryTreeNode[] = [];

  // First pass: create map of all categories with children array
  categories.forEach((cat) => {
    categoryMap.set(cat.id, { ...cat, children: [] });
  });

  // Second pass: build tree structure
  categories.forEach((cat) => {
    const category = categoryMap.get(cat.id)!;
    if (cat.parent_category_id && categoryMap.has(cat.parent_category_id)) {
      const parent = categoryMap.get(cat.parent_category_id)!;
      parent.children = parent.children || [];
      parent.children.push(category);
    } else {
      rootCategories.push(category);
    }
  });

  // Sort by order_position at each level
  const sortByOrder = (items: CategoryTreeNode[]) => {
    items.sort((a, b) => a.order_position - b.order_position);
    items.forEach((item) => {
      if (item.children && item.children.length > 0) {
        sortByOrder(item.children);
      }
    });
  };

  sortByOrder(rootCategories);
  return rootCategories;
}

export function MarketplaceCategoryTree({
  categories,
  isLoading,
  onEdit,
  onDelete,
  onAddSubcategory,
}: MarketplaceCategoryTreeProps) {
  const tree = useMemo(() => buildCategoryTree(categories), [categories]);

  if (isLoading) {
    return (
      <div className="space-y-2">
        {[...Array(6)].map((_, i) => (
          <div key={i} className="flex items-center gap-3 py-2 px-3">
            <Skeleton className="h-5 w-5" />
            <Skeleton className="h-8 w-8 rounded-full" />
            <div className="flex-1 space-y-1">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-3 w-24" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (tree.length === 0) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        Nenhuma categoria encontrada
      </div>
    );
  }

  return (
    <div className="space-y-1">
      {tree.map((category) => (
        <MarketplaceCategoryTreeItem
          key={category.id}
          category={category}
          onEdit={onEdit}
          onDelete={onDelete}
          onAddSubcategory={onAddSubcategory}
        />
      ))}
    </div>
  );
}
