import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useQuery } from "@tanstack/react-query";

interface ProductDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  productId: string | null;
  storeId?: string;
  onSuccess: () => void;
}

export const ProductDialog = ({ open, onOpenChange, productId, storeId, onSuccess }: ProductDialogProps) => {
  const [isLoading, setIsLoading] = useState(false);

  const { data: product } = useQuery({
    queryKey: ["product", productId],
    enabled: !!productId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select("*")
        .eq("id", productId!)
        .single();
      if (error) throw error;
      return data;
    },
  });

  const { data: categories } = useQuery({
    queryKey: ["categories", storeId],
    enabled: !!storeId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("product_categories")
        .select("*")
        .eq("store_id", storeId!)
        .order("order_position");
      if (error) throw error;
      return data;
    },
  });

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);

    const formData = new FormData(e.currentTarget);
    const categoryId = formData.get("category_id") as string;
    const productData = {
      store_id: storeId!,
      name: formData.get("name") as string,
      description: formData.get("description") as string,
      current_price: parseFloat(formData.get("current_price") as string),
      original_price: formData.get("original_price") ? parseFloat(formData.get("original_price") as string) : null,
      stock_quantity: formData.get("stock_quantity") ? parseInt(formData.get("stock_quantity") as string) : null,
      category_id: categoryId || null,
      gender: formData.get("gender") as "unisex" | "male" | "female",
      payment_conditions: formData.get("payment_conditions") as string,
      is_active: formData.get("is_active") === "on",
      is_featured: formData.get("is_featured") === "on",
    };

    let result;
    if (productId) {
      result = await supabase.from("products").update(productData).eq("id", productId);
    } else {
      result = await supabase.from("products").insert([productData]);
    }

    if (result.error) {
      toast.error("Erro ao salvar produto");
    } else {
      toast.success(productId ? "Produto atualizado" : "Produto criado");
      onSuccess();
      onOpenChange(false);
    }

    setIsLoading(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{productId ? "Editar Produto" : "Novo Produto"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Nome do Produto *</Label>
            <Input id="name" name="name" defaultValue={product?.name} required />
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Descrição</Label>
            <Textarea id="description" name="description" defaultValue={product?.description || ""} rows={4} />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="current_price">Preço Atual *</Label>
              <Input
                id="current_price"
                name="current_price"
                type="number"
                step="0.01"
                defaultValue={product?.current_price}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="original_price">Preço Original</Label>
              <Input
                id="original_price"
                name="original_price"
                type="number"
                step="0.01"
                defaultValue={product?.original_price || ""}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="stock_quantity">Estoque</Label>
              <Input
                id="stock_quantity"
                name="stock_quantity"
                type="number"
                defaultValue={product?.stock_quantity || ""}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="category_id">Categoria</Label>
              <Select name="category_id" defaultValue={product?.category_id || ""}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione" />
                </SelectTrigger>
                <SelectContent>
                  {categories?.map((cat) => (
                    <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="gender">Gênero</Label>
            <Select name="gender" defaultValue={product?.gender || "unisex"}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="unisex">Unissex</SelectItem>
                <SelectItem value="male">Masculino</SelectItem>
                <SelectItem value="female">Feminino</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="payment_conditions">Condições de Pagamento</Label>
            <Input
              id="payment_conditions"
              name="payment_conditions"
              defaultValue={product?.payment_conditions || ""}
              placeholder="Ex: 3x sem juros"
            />
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <Switch id="is_active" name="is_active" defaultChecked={product?.is_active ?? true} />
              <Label htmlFor="is_active">Ativo</Label>
            </div>
            <div className="flex items-center gap-2">
              <Switch id="is_featured" name="is_featured" defaultChecked={product?.is_featured ?? false} />
              <Label htmlFor="is_featured">Destaque</Label>
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading ? "Salvando..." : "Salvar"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};