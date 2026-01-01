import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { 
  ChevronDown, 
  ChevronRight, 
  FolderOpen, 
  Folder, 
  Plus, 
  Pencil, 
  Trash2,
  Package
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { z } from "zod";

interface Category {
  id: string;
  name: string;
  parent_category_id: string | null;
  level: number;
  order_position: number | null;
  productCount?: number;
  children?: Category[];
}

interface CategoryTreeItemProps {
  category: Category;
  storeId: string;
  onRefetch: () => void;
}

const categorySchema = z.object({
  name: z.string()
    .trim()
    .min(2, "Nome deve ter no mínimo 2 caracteres")
    .max(50, "Nome deve ter no máximo 50 caracteres")
});

export const CategoryTreeItem = ({ category, storeId, onRefetch }: CategoryTreeItemProps) => {
  const [isExpanded, setIsExpanded] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState(category.name);
  const [isCreatingChild, setIsCreatingChild] = useState(false);
  const [childName, setChildName] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const hasChildren = category.children && category.children.length > 0;
  const hasProducts = (category.productCount || 0) > 0;

  const handleEdit = async () => {
    const result = categorySchema.safeParse({ name: editName });
    if (!result.success) {
      toast.error(result.error.issues[0].message);
      return;
    }

    setIsLoading(true);
    try {
      const { error } = await supabase
        .from("product_categories")
        .update({ name: result.data.name })
        .eq("id", category.id);

      if (error) throw error;

      toast.success("Categoria atualizada");
      setIsEditing(false);
      onRefetch();
    } catch (error) {
      console.error(error);
      toast.error("Erro ao atualizar categoria");
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateChild = async () => {
    const result = categorySchema.safeParse({ name: childName });
    if (!result.success) {
      toast.error(result.error.issues[0].message);
      return;
    }

    setIsLoading(true);
    try {
      // Get highest order position for children
      const { data: existingChildren } = await supabase
        .from("product_categories")
        .select("order_position")
        .eq("store_id", storeId)
        .eq("parent_category_id", category.id)
        .order("order_position", { ascending: false })
        .limit(1);

      const nextPosition = existingChildren?.[0]?.order_position ? existingChildren[0].order_position + 1 : 0;

      const { error } = await supabase.from("product_categories").insert({
        store_id: storeId,
        name: result.data.name,
        parent_category_id: category.id,
        level: category.level + 1,
        order_position: nextPosition,
      });

      if (error) throw error;

      toast.success("Subcategoria criada");
      setChildName("");
      setIsCreatingChild(false);
      setIsExpanded(true); // Auto-expand to show new child
      onRefetch();
    } catch (error) {
      console.error(error);
      toast.error("Erro ao criar subcategoria");
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      // Check if has children
      if (hasChildren) {
        toast.error("Não é possível excluir categoria com subcategorias");
        setShowDeleteDialog(false);
        return;
      }

      // If has products, move them to null category
      if (hasProducts) {
        const { error: updateError } = await supabase
          .from("products")
          .update({ category_id: null })
          .eq("category_id", category.id);

        if (updateError) throw updateError;
      }

      const { error } = await supabase
        .from("product_categories")
        .delete()
        .eq("id", category.id);

      if (error) throw error;

      toast.success(hasProducts 
        ? "Categoria excluída e produtos movidos para 'Sem categoria'"
        : "Categoria excluída");
      setShowDeleteDialog(false);
      onRefetch();
    } catch (error) {
      console.error(error);
      toast.error("Erro ao excluir categoria");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div>
      <div 
        className="flex items-center gap-2 p-2 hover:bg-accent rounded-lg group"
        style={{ paddingLeft: `${category.level * 1.5 + 0.5}rem` }}
      >
        {/* Expand/Collapse */}
        {hasChildren ? (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-6 w-6"
            onClick={() => setIsExpanded(!isExpanded)}
          >
            {isExpanded ? (
              <ChevronDown className="h-4 w-4" />
            ) : (
              <ChevronRight className="h-4 w-4" />
            )}
          </Button>
        ) : (
          <div className="h-6 w-6" />
        )}

        {/* Icon */}
        {hasChildren ? (
          isExpanded ? (
            <FolderOpen className="h-4 w-4 text-primary" />
          ) : (
            <Folder className="h-4 w-4 text-muted-foreground" />
          )
        ) : (
          <Folder className="h-4 w-4 text-muted-foreground" />
        )}

        {/* Name (editable) */}
        {isEditing ? (
          <div className="flex-1 flex gap-2">
            <Input
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleEdit();
                if (e.key === "Escape") setIsEditing(false);
              }}
              autoFocus
              className="h-7"
            />
            <Button type="button" onClick={handleEdit} size="sm" disabled={isLoading}>
              {isLoading ? "..." : "OK"}
            </Button>
            <Button 
              type="button"
              variant="outline" 
              size="sm" 
              onClick={() => {
                setIsEditing(false);
                setEditName(category.name);
              }}
            >
              Cancelar
            </Button>
          </div>
        ) : (
          <>
            <span className="flex-1 font-medium">{category.name}</span>
            
            {/* Product count badge */}
            {hasProducts && (
              <div className="flex items-center gap-1 text-xs text-muted-foreground bg-muted px-2 py-1 rounded">
                <Package className="h-3 w-3" />
                <span>{category.productCount}</span>
              </div>
            )}

            {/* Action buttons (visible on hover) */}
            <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                onClick={() => setIsCreatingChild(true)}
                title="Adicionar subcategoria"
              >
                <Plus className="h-3.5 w-3.5" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                onClick={() => setIsEditing(true)}
                title="Editar"
              >
                <Pencil className="h-3.5 w-3.5" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-7 w-7 hover:bg-destructive/10 hover:text-destructive"
                onClick={() => setShowDeleteDialog(true)}
                title="Excluir"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </div>
          </>
        )}
      </div>

      {/* Create child form */}
      {isCreatingChild && (
        <div 
          className="flex gap-2 p-2 mt-1"
          style={{ paddingLeft: `${(category.level + 1) * 1.5 + 0.5}rem` }}
        >
          <Input
            placeholder="Nome da subcategoria"
            value={childName}
            onChange={(e) => setChildName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") handleCreateChild();
              if (e.key === "Escape") setIsCreatingChild(false);
            }}
            autoFocus
            className="h-7"
          />
          <Button type="button" onClick={handleCreateChild} size="sm" disabled={isLoading}>
            {isLoading ? "..." : "Criar"}
          </Button>
          <Button 
            type="button"
            variant="outline" 
            size="sm" 
            onClick={() => setIsCreatingChild(false)}
          >
            Cancelar
          </Button>
        </div>
      )}

      {/* Children */}
      {isExpanded && hasChildren && (
        <div className="space-y-1">
          {category.children!.map((child) => (
            <CategoryTreeItem
              key={child.id}
              category={child}
              storeId={storeId}
              onRefetch={onRefetch}
            />
          ))}
        </div>
      )}

      {/* Delete confirmation dialog */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir categoria?</AlertDialogTitle>
            <AlertDialogDescription>
              {hasChildren ? (
                "Esta categoria possui subcategorias. Exclua as subcategorias primeiro."
              ) : hasProducts ? (
                `Esta categoria possui ${category.productCount} produto(s). Os produtos serão movidos para "Sem categoria".`
              ) : (
                "Esta ação não pode ser desfeita."
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={isDeleting || hasChildren}
              className="bg-destructive hover:bg-destructive/90"
            >
              {isDeleting ? "Excluindo..." : "Excluir"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};