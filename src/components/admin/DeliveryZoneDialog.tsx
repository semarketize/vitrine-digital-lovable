import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface DeliveryZoneDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  storeId?: string;
  onSuccess: () => void;
}

export const DeliveryZoneDialog = ({ open, onOpenChange, storeId, onSuccess }: DeliveryZoneDialogProps) => {
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!storeId) return;
    
    setIsLoading(true);
    const formData = new FormData(e.currentTarget);

    const { error } = await supabase.from("delivery_zones").insert({
      store_id: storeId,
      km_start: parseFloat(formData.get("km_start") as string),
      km_end: parseFloat(formData.get("km_end") as string),
      price: parseFloat(formData.get("price") as string),
    });

    if (error) {
      toast.error("Erro ao adicionar zona de entrega");
    } else {
      toast.success("Zona de entrega adicionada");
      onSuccess();
      onOpenChange(false);
    }

    setIsLoading(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Adicionar Zona de Entrega</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="km_start">KM Inicial *</Label>
              <Input id="km_start" name="km_start" type="number" step="0.1" required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="km_end">KM Final *</Label>
              <Input id="km_end" name="km_end" type="number" step="0.1" required />
            </div>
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
