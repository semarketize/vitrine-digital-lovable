import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { CalendarIcon } from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";

interface CouponDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  couponId: string | null;
  storeId?: string;
  onSuccess: () => void;
}

export const CouponDialog = ({ open, onOpenChange, couponId, storeId, onSuccess }: CouponDialogProps) => {
  const [isLoading, setIsLoading] = useState(false);
  const [hasExpiration, setHasExpiration] = useState(false);
  const [validFrom, setValidFrom] = useState<Date | undefined>(undefined);
  const [validUntil, setValidUntil] = useState<Date | undefined>(undefined);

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

  // Inicializar datas quando editar cupom existente
  useEffect(() => {
    if (coupon) {
      if (coupon.valid_from || coupon.valid_until) {
        setHasExpiration(true);
        if (coupon.valid_from) setValidFrom(new Date(coupon.valid_from));
        if (coupon.valid_until) setValidUntil(new Date(coupon.valid_until));
      } else {
        setHasExpiration(false);
        setValidFrom(undefined);
        setValidUntil(undefined);
      }
    }
  }, [coupon]);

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
      valid_from: hasExpiration && validFrom ? validFrom.toISOString() : null,
      valid_until: hasExpiration && validUntil ? validUntil.toISOString() : null,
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

          <div className="space-y-4 pt-4 border-t">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label htmlFor="has-expiration">Data de Validade</Label>
                <p className="text-sm text-muted-foreground">
                  Definir período de validade para este cupom
                </p>
              </div>
              <Switch
                id="has-expiration"
                checked={hasExpiration}
                onCheckedChange={setHasExpiration}
              />
            </div>

            {hasExpiration && (
              <div className="grid grid-cols-2 gap-4 pl-4">
                <div className="space-y-2">
                  <Label>Data de Início</Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className={cn(
                          "w-full justify-start text-left font-normal",
                          !validFrom && "text-muted-foreground"
                        )}
                      >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {validFrom ? format(validFrom, "dd/MM/yyyy") : "Selecionar"}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={validFrom}
                        onSelect={setValidFrom}
                        initialFocus
                        className="pointer-events-auto"
                      />
                    </PopoverContent>
                  </Popover>
                </div>

                <div className="space-y-2">
                  <Label>Data de Término</Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className={cn(
                          "w-full justify-start text-left font-normal",
                          !validUntil && "text-muted-foreground"
                        )}
                      >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {validUntil ? format(validUntil, "dd/MM/yyyy") : "Selecionar"}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={validUntil}
                        onSelect={setValidUntil}
                        initialFocus
                        disabled={(date) => validFrom ? date < validFrom : false}
                        className="pointer-events-auto"
                      />
                    </PopoverContent>
                  </Popover>
                </div>
              </div>
            )}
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