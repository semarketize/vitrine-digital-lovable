import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { z } from "zod";

interface DeliveryZoneDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  storeId?: string;
  onSuccess: () => void;
}

export const DeliveryZoneDialog = ({ open, onOpenChange, storeId, onSuccess }: DeliveryZoneDialogProps) => {
  const [isLoading, setIsLoading] = useState(false);

  const deliveryZoneSchema = z.object({
    km_start: z.number()
      .min(0, "KM inicial deve ser maior ou igual a 0")
      .max(9999, "KM inicial muito alto"),
    km_end: z.number()
      .min(0, "KM final deve ser maior ou igual a 0")
      .max(9999, "KM final muito alto"),
    price: z.number()
      .min(0, "Preço deve ser maior ou igual a 0")
      .max(9999.99, "Preço muito alto")
  }).refine(data => data.km_end > data.km_start, {
    message: "KM final deve ser maior que KM inicial",
    path: ["km_end"]
  });

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!storeId) return;
    
    setIsLoading(true);
    const formData = new FormData(e.currentTarget);

    const rawData = {
      km_start: parseFloat(formData.get("km_start") as string),
      km_end: parseFloat(formData.get("km_end") as string),
      price: parseFloat(formData.get("price") as string)
    };

    // Validar dados
    const result = deliveryZoneSchema.safeParse(rawData);
    
    if (!result.success) {
      toast.error(result.error.issues[0].message);
      setIsLoading(false);
      return;
    }

    const { error } = await supabase.from("delivery_zones").insert({
      store_id: storeId,
      km_start: result.data.km_start,
      km_end: result.data.km_end,
      price: result.data.price,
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
          <DialogDescription className="sr-only">
            Adicionar zona de entrega por distância
          </DialogDescription>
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
