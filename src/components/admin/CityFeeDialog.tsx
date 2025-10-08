import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface CityFeeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  storeId?: string;
  onSuccess: () => void;
}

export const CityFeeDialog = ({ open, onOpenChange, storeId, onSuccess }: CityFeeDialogProps) => {
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!storeId) return;
    
    setIsLoading(true);
    const formData = new FormData(e.currentTarget);

    const { error } = await supabase.from("city_delivery_fees").insert({
      store_id: storeId,
      city_name: formData.get("city_name") as string,
      price: parseFloat(formData.get("price") as string),
    });

    if (error) {
      toast.error("Erro ao adicionar frete por cidade");
    } else {
      toast.success("Frete por cidade adicionado");
      onSuccess();
      onOpenChange(false);
    }

    setIsLoading(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Adicionar Frete por Cidade</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="city_name">Nome da Cidade *</Label>
            <Input id="city_name" name="city_name" required placeholder="Ex: São Paulo" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="price">Preço do Frete (R$) *</Label>
            <Input id="price" name="price" type="number" step="0.01" required />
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
