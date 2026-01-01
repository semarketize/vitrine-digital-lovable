import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, FolderTree } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useQuery } from "@tanstack/react-query";
import { CategoryTreeItem } from "./CategoryTreeItem";
import { z } from "zod";

interface CategoryManagerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  storeId?: string;
  onSuccess: () => void;
}

interface Category {
  id: string;
  name: string;
  parent_category_id: string | null;
  level: number;
  order_position: number | null;
}

interface CategoryWithProducts extends Category {
  productCount?: number;
  children?: CategoryWithProducts[];
}

const categorySchema = z.object({
  name: z.string()
    .trim()
    .min(2, "Nome deve ter no mínimo 2 caracteres")
    .max(50, "Nome deve ter no máximo 50 caracteres")
});

export const CategoryManager = ({ open, onOpenChange, storeId, onSuccess }: CategoryManagerProps) => {
  const [isCreatingRoot, setIsCreatingRoot] = useState(false);
  const [newRootName, setNewRootName] = useState("");
  const [isLoadingCreate, setIsLoadingCreate] = useState(false);

  // Fetch all categories
  const { data: categories, refetch } = useQuery({
    queryKey: ["all-categories", storeId],
    enabled: !!storeId && open,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("product_categories")
        .select("*")
        .eq("store_id", storeId!)
        .order("order_position");
      if (error) throw error;
      return data as Category[];
    }
  });

  // Fetch product counts per category
  const { data: productCounts } = useQuery({
    queryKey: ["category-product-counts", storeId],
    enabled: !!storeId && open,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select("category_id")
        .eq("store_id", storeId!);
      
      if (error) throw error;
      
      const counts: Record<string, number> = {};
      data?.forEach(product => {
        if (product.category_id) {
          counts[product.category_id] = (counts[product.category_id] || 0) + 1;
        }
      });
      return counts;
    }
  });

  // Build hierarchical tree
  const buildTree = (categories: Category[]): CategoryWithProducts[] => {
    const categoryMap = new Map<string, CategoryWithProducts>();
    const rootCategories: CategoryWithProducts[] = [];

    // Create map with product counts
    categories.forEach(cat => {
      categoryMap.set(cat.id, {
        ...cat,
        productCount: productCounts?.[cat.id] || 0,
        children: []
      });
    });

    // Build hierarchy
    categories.forEach(cat => {
      const category = categoryMap.get(cat.id)!;
      if (cat.parent_category_id) {
        const parent = categoryMap.get(cat.parent_category_id);
        if (parent) {
          parent.children!.push(category);
        }
      } else {
        rootCategories.push(category);
      }
    });

    return rootCategories;
  };

  const categoryTree = categories ? buildTree(categories) : [];

  const handleCreateRoot = async () => {
    if (!newRootName.trim()) {
      toast.error("Digite um nome para a categoria");
      return;
    }

    const result = categorySchema.safeParse({ name: newRootName });
    if (!result.success) {
      toast.error(result.error.issues[0].message);
      return;
    }

    setIsLoadingCreate(true);
    try {
      // Get highest order position
      const { data: existingCategories } = await supabase
        .from("product_categories")
        .select("order_position")
        .eq("store_id", storeId!)
        .eq("level", 0)
        .order("order_position", { ascending: false })
        .limit(1);

      const nextPosition = existingCategories?.[0]?.order_position ? existingCategories[0].order_position + 1 : 0;

      const { error } = await supabase.from("product_categories").insert({
        store_id: storeId!,
        name: result.data.name,
        parent_category_id: null,
        level: 0,
        order_position: nextPosition,
      });

      if (error) throw error;

      toast.success("Categoria criada com sucesso");
      setNewRootName("");
      setIsCreatingRoot(false);
      refetch();
      onSuccess();
    } catch (error) {
      console.error(error);
      toast.error("Erro ao criar categoria");
    } finally {
      setIsLoadingCreate(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[80vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FolderTree className="h-5 w-5" />
            Gerenciar Categorias
          </DialogTitle>
          <DialogDescription className="sr-only">
            Gerenciar categorias de produtos da loja
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 overflow-y-auto flex-1 pr-2">
          {/* Create Root Category */}
          <div className="space-y-2 pb-4 border-b">
            {isCreatingRoot ? (
              <div className="flex gap-2">
                <Input
                  placeholder="Nome da categoria principal"
                  value={newRootName}
                  onChange={(e) => setNewRootName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleCreateRoot();
                    if (e.key === "Escape") setIsCreatingRoot(false);
                  }}
                  autoFocus
                />
                <Button type="button" onClick={handleCreateRoot} disabled={isLoadingCreate}>
                  {isLoadingCreate ? "Criando..." : "Criar"}
                </Button>
                <Button type="button" variant="outline" onClick={() => setIsCreatingRoot(false)}>
                  Cancelar
                </Button>
              </div>
            ) : (
              <Button type="button" onClick={() => setIsCreatingRoot(true)} className="w-full" variant="outline">
                <Plus className="mr-2 h-4 w-4" />
                Nova Categoria Principal
              </Button>
            )}
          </div>

          {/* Category Tree */}
          {categoryTree.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <FolderTree className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>Nenhuma categoria criada ainda</p>
              <p className="text-sm">Crie sua primeira categoria para começar</p>
            </div>
          ) : (
            <div className="space-y-1">
              {categoryTree.map((category) => (
                <CategoryTreeItem
                  key={category.id}
                  category={category}
                  storeId={storeId!}
                  onRefetch={() => {
                    refetch();
                    onSuccess();
                  }}
                />
              ))}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};