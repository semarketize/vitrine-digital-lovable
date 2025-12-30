import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { z } from "zod";

interface CityFeeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  storeId?: string;
  onSuccess: () => void;
}

export const CityFeeDialog = ({ open, onOpenChange, storeId, onSuccess }: CityFeeDialogProps) => {
  const [isLoading, setIsLoading] = useState(false);

  const cityFeeSchema = z.object({
    city_name: z.string()
      .trim()
      .min(2, "Nome da cidade deve ter no mínimo 2 caracteres")
      .max(100, "Nome da cidade muito longo")
      .regex(/^[a-zA-ZÀ-ÿ\s]+$/, "Nome deve conter apenas letras"),
    price: z.number()
      .min(0, "Preço deve ser maior ou igual a 0")
      .max(9999.99, "Preço muito alto")
  });

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!storeId) return;
    
    setIsLoading(true);
    const formData = new FormData(e.currentTarget);

    const rawData = {
      city_name: formData.get("city_name") as string,
      price: parseFloat(formData.get("price") as string)
    };

    // Validar dados
    const result = cityFeeSchema.safeParse(rawData);
    
    if (!result.success) {
      toast.error(result.error.issues[0].message);
      setIsLoading(false);
      return;
    }

    const { error } = await supabase.from("city_delivery_fees").insert({
      store_id: storeId,
      city_name: result.data.city_name,
      price: result.data.price,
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
          <DialogDescription className="sr-only">
            Adicionar taxa de entrega por cidade
          </DialogDescription>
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
