import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useQuery } from "@tanstack/react-query";
import { z } from "zod";

interface CouponDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  couponId: string | null;
  storeId?: string;
  onSuccess: () => void;
}

export const CouponDialog = ({ open, onOpenChange, couponId, storeId, onSuccess }: CouponDialogProps) => {
  const [isLoading, setIsLoading] = useState(false);

  const { data: coupon } = useQuery({
    queryKey: ["coupon", couponId],
    enabled: !!couponId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("discount_coupons")
        .select("*")
        .eq("id", couponId!)
        .single();
      if (error) throw error;
      return data;
    },
  });

  const couponSchema = z.object({
    code: z.string()
      .trim()
      .min(3, "Código deve ter no mínimo 3 caracteres")
      .max(20, "Código deve ter no máximo 20 caracteres")
      .regex(/^[A-Z0-9]+$/, "Código deve conter apenas letras e números (sem espaços)"),
    discount_type: z.enum(["fixed", "percentage"], {
      errorMap: () => ({ message: "Tipo de desconto inválido" })
    }),
    discount_value: z.number()
      .min(0, "Valor deve ser maior ou igual a 0")
      .refine((val) => val > 0, "Valor deve ser maior que 0")
  }).refine((data) => {
    if (data.discount_type === "percentage" && data.discount_value > 100) {
      return false;
    }
    return true;
  }, {
    message: "Porcentagem não pode ser maior que 100%",
    path: ["discount_value"]
  });

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);

    const formData = new FormData(e.currentTarget);
    const rawData = {
      code: (formData.get("code") as string).toUpperCase(),
      discount_type: formData.get("discount_type") as "fixed" | "percentage",
      discount_value: parseFloat(formData.get("discount_value") as string)
    };

    // Validar dados
    const validationResult = couponSchema.safeParse(rawData);
    
    if (!validationResult.success) {
      toast.error(validationResult.error.issues[0].message);
      setIsLoading(false);
      return;
    }

    const couponData = {
      store_id: storeId,
      code: validationResult.data.code,
      discount_type: validationResult.data.discount_type,
      discount_value: validationResult.data.discount_value,
      is_active: true,
    };

    let result;
    if (couponId) {
      result = await supabase.from("discount_coupons").update(couponData).eq("id", couponId);
    } else {
      result = await supabase.from("discount_coupons").insert(couponData);
    }

    if (result.error) {
      toast.error("Erro ao salvar cupom");
    } else {
      toast.success(couponId ? "Cupom atualizado" : "Cupom criado");
      onSuccess();
      onOpenChange(false);
    }

    setIsLoading(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{couponId ? "Editar Cupom" : "Novo Cupom"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="code">Código do Cupom *</Label>
            <Input
              id="code"
              name="code"
              defaultValue={coupon?.code}
              placeholder="DESCONTO10"
              required
              className="uppercase"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="discount_type">Tipo de Desconto *</Label>
            <Select name="discount_type" defaultValue={coupon?.discount_type || "percentage"} required>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="percentage">Porcentagem (%)</SelectItem>
                <SelectItem value="fixed">Valor Fixo (R$)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="discount_value">Valor do Desconto *</Label>
            <Input
              id="discount_value"
              name="discount_value"
              type="number"
              step="0.01"
              defaultValue={coupon?.discount_value}
              required
            />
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