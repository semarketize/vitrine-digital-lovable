import { useMemo } from "react";
import { MarketplaceCategoryTreeItem, CategoryTreeNode } from "./MarketplaceCategoryTreeItem";
import { Skeleton } from "@/components/ui/skeleton";
import { FolderTree, Info } from "lucide-react";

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
      <div className="space-y-4">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="rounded-lg border p-4">
            <div className="flex items-center gap-3">
              <Skeleton className="h-10 w-10 rounded-full" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-5 w-40" />
                <Skeleton className="h-4 w-24" />
              </div>
              <Skeleton className="h-8 w-24" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (tree.length === 0) {
    return (
      <div className="text-center py-16 space-y-4">
        <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mx-auto">
          <FolderTree className="h-8 w-8 text-muted-foreground" />
        </div>
        <div>
          <h3 className="font-medium text-lg">Nenhuma categoria encontrada</h3>
          <p className="text-muted-foreground text-sm mt-1">
            Crie sua primeira categoria principal para começar a organizar o marketplace.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {/* Help tooltip */}
      <div className="flex items-start gap-2 p-3 rounded-lg bg-blue-50 dark:bg-blue-950/30 text-blue-800 dark:text-blue-200 text-sm mb-4">
        <Info className="h-4 w-4 mt-0.5 flex-shrink-0" />
        <div>
          <strong>Dica:</strong> Categorias principais aparecem no carrossel do marketplace. 
          Subcategorias ajudam a organizar melhor as lojas dentro de cada categoria.
        </div>
      </div>

      {/* Category Tree */}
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
