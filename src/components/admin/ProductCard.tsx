import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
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
import { Edit, Trash2, Package, Copy, Globe } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useQuery } from "@tanstack/react-query";
import { getProductPrimaryImage } from "@/lib/productUtils";

interface ProductCardProps {
  product: {
    id: string;
    name: string;
    current_price: number;
    is_active: boolean;
    is_featured: boolean;
    has_variants: boolean;
    stock_quantity: number | null;
    discount_active?: boolean;
    show_on_marketplace?: boolean;
    product_categories?: { name: string } | null;
    product_images?: { image_url: string; order_position: number | null }[];
  };
  onEdit: () => void;
  onDuplicate: () => void;
  onRefetch: () => void;
}

export const ProductCard = ({ product, onEdit, onDuplicate, onRefetch }: ProductCardProps) => {
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isToggling, setIsToggling] = useState(false);

  const mainImage = getProductPrimaryImage(product);

  const { data: variantsCount } = useQuery({
    queryKey: ["product-variants-count", product.id],
    queryFn: async () => {
      if (!product.has_variants) return 0;
      const { count } = await supabase
        .from("product_variants")
        .select("*", { count: "exact", head: true })
        .eq("product_id", product.id)
        .eq("is_active", true);
      return count || 0;
    },
    enabled: product.has_variants,
  });

  const handleToggleActive = async () => {
    setIsToggling(true);
    const { error } = await supabase
      .from("products")
      .update({ is_active: !product.is_active })
      .eq("id", product.id);

    setIsToggling(false);

    if (error) {
      toast.error("Erro ao atualizar produto");
      return;
    }

    toast.success("Produto atualizado");
    onRefetch();
  };

  const handleDelete = async () => {
    setIsDeleting(true);
    const { error } = await supabase
      .from("products")
      .delete()
      .eq("id", product.id);

    setIsDeleting(false);
    setShowDeleteDialog(false);

    if (error) {
      toast.error("Erro ao excluir produto");
      return;
    }

    toast.success("Produto excluído");
    onRefetch();
  };

  return (
    <>
      <Card className="overflow-hidden group hover:shadow-md transition-all duration-200 hover:-translate-y-0.5">
        <div className="aspect-square relative bg-muted overflow-hidden">
          {mainImage ? (
            <img src={mainImage} alt={product.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-muted-foreground">
              Sem imagem
            </div>
          )}
          <div className="absolute top-2 left-2 flex flex-col gap-1">
            {product.is_featured && (
              <Badge className="shadow-sm">Destaque</Badge>
            )}
            {product.discount_active && product.show_on_marketplace && (
              <Badge variant="outline" className="bg-blue-50 border-blue-200 text-blue-700 shadow-sm">
                <Globe className="w-3 h-3 mr-1" />
                Marketplace
              </Badge>
            )}
          </div>
        </div>
        <div className="p-4 space-y-3">
          <div>
            <h3 className="font-semibold line-clamp-2">{product.name}</h3>
            <p className="text-sm text-muted-foreground">
              {product.product_categories?.name || "Sem categoria"}
            </p>
            {product.has_variants && variantsCount && variantsCount > 0 && (
              <div className="flex items-center gap-1 mt-1">
                <Package className="h-3 w-3 text-primary" />
                <span className="text-xs text-primary font-medium">
                  {variantsCount} variações
                </span>
              </div>
            )}
          </div>
          <div>
            <div className="text-lg font-bold text-primary">
              R$ {product.current_price.toFixed(2)}
            </div>
            {product.stock_quantity !== null && (
              <div className="text-sm text-muted-foreground">
                Estoque: {product.stock_quantity}
              </div>
            )}
          </div>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Switch 
                checked={product.is_active} 
                onCheckedChange={handleToggleActive}
                disabled={isToggling}
              />
              <span className="text-sm">{product.is_active ? "Ativo" : "Inativo"}</span>
            </div>
            <div className="flex gap-1">
              <Button variant="ghost" size="icon" onClick={onEdit} title="Editar">
                <Edit className="h-4 w-4" />
              </Button>
              <Button variant="ghost" size="icon" onClick={onDuplicate} title="Duplicar">
                <Copy className="h-4 w-4" />
              </Button>
              <Button 
                variant="ghost" 
                size="icon" 
                onClick={() => setShowDeleteDialog(true)} 
                title="Excluir"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </Card>

      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir produto?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta ação não pode ser desfeita. O produto "{product.name}" será removido permanentemente.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} disabled={isDeleting}>
              {isDeleting ? "Excluindo..." : "Excluir"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};
