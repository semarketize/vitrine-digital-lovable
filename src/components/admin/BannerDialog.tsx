import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface BannerDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  storeId?: string;
  onSuccess: () => void;
}

export const BannerDialog = ({ open, onOpenChange, storeId, onSuccess }: BannerDialogProps) => {
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!storeId) return;

    setIsLoading(true);
    const formData = new FormData(e.currentTarget);
    const file = formData.get("banner_image") as File;

    if (!file || file.size === 0) {
      toast.error("Por favor, selecione uma imagem");
      setIsLoading(false);
      return;
    }

    // Validate file size (max 5MB)
    const maxSize = 5 * 1024 * 1024;
    if (file.size > maxSize) {
      toast.error("Imagem muito grande. Tamanho máximo: 5MB");
      setIsLoading(false);
      return;
    }

    // Validate file type
    const allowedTypes = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
    if (!allowedTypes.includes(file.type)) {
      toast.error("Formato inválido. Use JPG, PNG ou WEBP");
      setIsLoading(false);
      return;
    }

    const fileExt = file.name.split('.').pop();
    const fileName = `${storeId}-${Date.now()}.${fileExt}`;

    toast.loading("Fazendo upload do banner...");

    const { error: uploadError } = await supabase.storage
      .from('store-banners')
      .upload(fileName, file);

    if (uploadError) {
      toast.dismiss();
      toast.error("Erro ao fazer upload: " + uploadError.message);
      setIsLoading(false);
      return;
    }

    const { data: { publicUrl } } = supabase.storage
      .from('store-banners')
      .getPublicUrl(fileName);

    // Get the highest order_position
    const { data: existingBanners } = await supabase
      .from("store_banners")
      .select("order_position")
      .eq("store_id", storeId)
      .order("order_position", { ascending: false })
      .limit(1);

    const nextPosition = existingBanners && existingBanners.length > 0 
      ? (existingBanners[0].order_position || 0) + 1 
      : 0;

    const { error } = await supabase
      .from("store_banners")
      .insert({
        store_id: storeId,
        image_url: publicUrl,
        link_url: formData.get("link_url") as string || null,
        order_position: nextPosition,
      });

    toast.dismiss();

    if (error) {
      toast.error("Erro ao adicionar banner");
    } else {
      toast.success("Banner adicionado com sucesso!");
      onSuccess();
      onOpenChange(false);
    }

    setIsLoading(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Adicionar Banner</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="banner_image">Imagem do Banner *</Label>
            <Input 
              id="banner_image" 
              name="banner_image" 
              type="file" 
              accept="image/jpeg,image/jpg,image/png,image/webp" 
              required 
            />
            <p className="text-xs text-muted-foreground">
              Dimensões recomendadas: 1200x400px (proporção 3:1)<br />
              Tamanho máximo: 5MB | Formatos: JPG, PNG, WEBP
            </p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="link_url">URL de Destino (opcional)</Label>
            <Input id="link_url" name="link_url" placeholder="https://..." />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading ? "Adicionando..." : "Adicionar"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
