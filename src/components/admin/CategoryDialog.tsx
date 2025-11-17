import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { z } from "zod";
import { useQuery } from "@tanstack/react-query";

interface CategoryDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  storeId?: string;
  onSuccess: () => void;
}

export const CategoryDialog = ({ open, onOpenChange, storeId, onSuccess }: CategoryDialogProps) => {
  const [isLoading, setIsLoading] = useState(false);
  const [parentCategoryId, setParentCategoryId] = useState<string | null>(null);

  // Fetch parent categories (only level 0)
  const { data: parentCategories } = useQuery({
    queryKey: ["parent-categories", storeId],
    enabled: !!storeId && open,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("product_categories")
        .select("id, name")
        .eq("store_id", storeId!)
        .eq("level", 0)
        .order("order_position");
      if (error) throw error;
      return data || [];
    }
  });

  const categorySchema = z.object({
    name: z.string()
      .trim()
      .min(2, "Nome deve ter no mínimo 2 caracteres")
      .max(50, "Nome deve ter no máximo 50 caracteres")
  });

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const formData = new FormData(e.currentTarget);
      const rawData = {
        name: formData.get("name") as string
      };

      // Validar dados
      const result = categorySchema.safeParse(rawData);
      
      if (!result.success) {
        toast.error(result.error.issues[0].message);
        setIsLoading(false);
        return;
      }

      // Get the highest order_position
      const { data: existingCategories } = await supabase
        .from("product_categories")
        .select("order_position")
        .eq("store_id", storeId!)
        .order("order_position", { ascending: false })
        .limit(1);

      const nextPosition = existingCategories?.[0]?.order_position ? existingCategories[0].order_position + 1 : 0;

      const { error } = await supabase.from("product_categories").insert({
        store_id: storeId!,
        name: result.data.name,
        parent_category_id: parentCategoryId,
        level: parentCategoryId ? 1 : 0,
        order_position: nextPosition,
      });

      if (error) throw error;

      toast.success("Categoria criada");
      onSuccess();
      onOpenChange(false);
    } catch (error) {
      console.error(error);
      toast.error("Erro ao criar categoria");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Nova Categoria</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Nome da Categoria *</Label>
            <Input id="name" name="name" required placeholder="Ex: Camisetas" />
          </div>

          <div className="space-y-2">
            <Label htmlFor="parent">Categoria Pai (Opcional)</Label>
            <Select
              value={parentCategoryId || "none"}
              onValueChange={(value) => setParentCategoryId(value === "none" ? null : value)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Categoria Principal" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Categoria Principal</SelectItem>
                {parentCategories?.map((cat) => (
                  <SelectItem key={cat.id} value={cat.id}>
                    {cat.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">
              Deixe em branco para criar uma categoria principal ou selecione uma categoria pai para criar uma subcategoria
            </p>
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading ? "Criando..." : "Criar"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
