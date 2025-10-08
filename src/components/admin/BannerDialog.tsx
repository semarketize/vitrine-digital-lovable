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

    const { error } = await supabase.from("store_banners").insert({
      store_id: storeId,
      image_url: formData.get("image_url") as string,
      link_url: formData.get("link_url") as string || null,
      order_position: 0,
    });

    if (error) {
      toast.error("Erro ao adicionar banner");
    } else {
      toast.success("Banner adicionado com sucesso");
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
            <Label htmlFor="image_url">URL da Imagem *</Label>
            <Input id="image_url" name="image_url" required placeholder="https://..." />
            <p className="text-xs text-muted-foreground">Proporção recomendada: 3:1 (ex: 1200x400px)</p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="link_url">Link (opcional)</Label>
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
