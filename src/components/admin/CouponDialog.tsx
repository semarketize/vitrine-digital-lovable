import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { CalendarIcon, Ticket, Settings2, Globe, MapPin, Store } from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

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
  const [discountType, setDiscountType] = useState<"fixed" | "percentage">("percentage");
  const [showOnMarketplace, setShowOnMarketplace] = useState(true);
  const [showOnStore, setShowOnStore] = useState(true);
  const [usageType, setUsageType] = useState<"online" | "in_store" | "both">("online");

  const { data: coupon } = useQuery({
    queryKey: ["coupon", couponId],
    enabled: !!couponId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("discount_coupons")
        .select("*")
        .eq("id", couponId!)
        .maybeSingle();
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
      setDiscountType(coupon.discount_type || "percentage");
      setShowOnMarketplace((coupon as any).show_on_marketplace !== false);
      setShowOnStore((coupon as any).show_on_store !== false);
      setUsageType((coupon as any).usage_type || "online");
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

    const minPurchase = formData.get("min_purchase_amount") as string;
    const maxDiscount = formData.get("max_discount_amount") as string;
    const usageLimit = formData.get("usage_limit") as string;
    const usageLimitPerCustomer = formData.get("usage_limit_per_customer") as string;
    const description = formData.get("description") as string;

    const couponData = {
      store_id: storeId,
      code: validationResult.data.code,
      discount_type: validationResult.data.discount_type,
      discount_value: validationResult.data.discount_value,
      is_active: true,
      valid_from: hasExpiration && validFrom ? validFrom.toISOString() : null,
      valid_until: hasExpiration && validUntil ? validUntil.toISOString() : null,
      min_purchase_amount: minPurchase ? parseFloat(minPurchase) : 0,
      max_discount_amount: maxDiscount ? parseFloat(maxDiscount) : null,
      usage_limit: usageLimit ? parseInt(usageLimit) : null,
      usage_limit_per_customer: usageLimitPerCustomer ? parseInt(usageLimitPerCustomer) : null,
      description: description || null,
      show_on_marketplace: showOnMarketplace,
      show_on_store: showOnStore,
      usage_type: usageType,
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
      <DialogContent className="max-w-2xl max-h-[90vh]">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-purple-500/10 text-purple-600">
              <Ticket className="h-5 w-5" />
            </div>
            <DialogTitle>{couponId ? "Editar Cupom" : "Novo Cupom"}</DialogTitle>
          </div>
          <DialogDescription className="sr-only">
            Gerenciar cupom de desconto
          </DialogDescription>
        </DialogHeader>
        <ScrollArea className="max-h-[calc(90vh-120px)] pr-4">
          <form onSubmit={handleSubmit} className="space-y-6">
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
            <Label htmlFor="description">Descrição</Label>
            <Textarea
              id="description"
              name="description"
              defaultValue={coupon?.description || ""}
              placeholder="Descrição interna do cupom (opcional)"
              rows={2}
              maxLength={200}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="discount_type">Tipo de Desconto *</Label>
              <Select 
                name="discount_type" 
                value={discountType}
                onValueChange={(value: "fixed" | "percentage") => setDiscountType(value)}
                required
              >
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
                min="0"
                max={discountType === "percentage" ? "100" : undefined}
                defaultValue={coupon?.discount_value}
                required
                placeholder={discountType === "percentage" ? "Ex: 20" : "Ex: 50.00"}
              />
            </div>
          </div>

          {discountType === "percentage" && (
            <div className="space-y-2">
              <Label htmlFor="max_discount_amount">Desconto Máximo em R$ (opcional)</Label>
              <Input
                id="max_discount_amount"
                name="max_discount_amount"
                type="number"
                step="0.01"
                min="0"
                defaultValue={coupon?.max_discount_amount || ""}
                placeholder="Ex: 50.00 (limite máximo de desconto)"
              />
              <p className="text-sm text-muted-foreground">
                Para cupons percentuais, limite o valor máximo de desconto em reais
              </p>
            </div>
          )}

          <div className="space-y-4 pt-4 border-t">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-amber-500/10 text-amber-600">
                <Settings2 className="h-4 w-4" />
              </div>
              <h3 className="font-semibold text-sm">Restrições de Uso</h3>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="min_purchase_amount">Valor Mínimo de Compra</Label>
                <Input
                  id="min_purchase_amount"
                  name="min_purchase_amount"
                  type="number"
                  step="0.01"
                  min="0"
                  defaultValue={coupon?.min_purchase_amount || ""}
                  placeholder="Ex: 100.00"
                />
                <p className="text-xs text-muted-foreground">
                  Valor mínimo no carrinho para aplicar cupom
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="usage_limit">Limite Total de Usos</Label>
                <Input
                  id="usage_limit"
                  name="usage_limit"
                  type="number"
                  min="1"
                  defaultValue={coupon?.usage_limit || ""}
                  placeholder="Ex: 100"
                />
                <p className="text-xs text-muted-foreground">
                  Quantidade máxima de vezes que o cupom pode ser usado
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="usage_limit_per_customer">Limite por Cliente (CPF/Email)</Label>
              <Input
                id="usage_limit_per_customer"
                name="usage_limit_per_customer"
                type="number"
                min="1"
                defaultValue={(coupon as any)?.usage_limit_per_customer || ""}
                placeholder="Ex: 1 (deixe vazio para ilimitado)"
              />
              <p className="text-xs text-muted-foreground">
                Quantas vezes cada cliente pode usar este cupom (baseado em CPF e email)
              </p>
            </div>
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

          {/* Usage Type */}
          <div className="space-y-4 pt-4 border-t">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-blue-500/10 text-blue-600">
                <MapPin className="h-4 w-4" />
              </div>
              <h3 className="font-semibold text-sm">Onde o cupom pode ser usado</h3>
            </div>
            
            <div className="grid grid-cols-3 gap-3">
              <button
                type="button"
                onClick={() => setUsageType("online")}
                className={cn(
                  "p-3 rounded-lg border text-center transition-all",
                  usageType === "online" 
                    ? "border-primary bg-primary/5 ring-1 ring-primary" 
                    : "border-border hover:border-primary/50"
                )}
              >
                <Globe className="w-5 h-5 mx-auto mb-1.5 text-blue-600" />
                <span className="text-sm font-medium">Online</span>
                <p className="text-[10px] text-muted-foreground mt-0.5">Vitrine digital</p>
              </button>
              
              <button
                type="button"
                onClick={() => setUsageType("in_store")}
                className={cn(
                  "p-3 rounded-lg border text-center transition-all",
                  usageType === "in_store" 
                    ? "border-primary bg-primary/5 ring-1 ring-primary" 
                    : "border-border hover:border-primary/50"
                )}
              >
                <Store className="w-5 h-5 mx-auto mb-1.5 text-green-600" />
                <span className="text-sm font-medium">Presencial</span>
                <p className="text-[10px] text-muted-foreground mt-0.5">No estabelecimento</p>
              </button>
              
              <button
                type="button"
                onClick={() => setUsageType("both")}
                className={cn(
                  "p-3 rounded-lg border text-center transition-all",
                  usageType === "both" 
                    ? "border-primary bg-primary/5 ring-1 ring-primary" 
                    : "border-border hover:border-primary/50"
                )}
              >
                <div className="flex items-center justify-center gap-0.5 mb-1.5">
                  <Globe className="w-4 h-4 text-blue-600" />
                  <span className="text-muted-foreground">+</span>
                  <Store className="w-4 h-4 text-green-600" />
                </div>
                <span className="text-sm font-medium">Ambos</span>
                <p className="text-[10px] text-muted-foreground mt-0.5">Online e presencial</p>
              </button>
            </div>
          </div>

          {/* Visibility */}
          <div className="space-y-4 pt-4 border-t">
            <div className="flex items-center gap-2 mb-2">
              <div className="p-1.5 rounded-lg bg-indigo-500/10 text-indigo-600">
                <Globe className="h-4 w-4" />
              </div>
              <h3 className="font-semibold text-sm">Visibilidade do Cupom</h3>
            </div>

            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <Label htmlFor="show-on-store">Exibir na Vitrine da Loja</Label>
                  <Badge variant="outline" className="text-xs">
                    <Store className="w-3 h-3 mr-1" />
                    Loja
                  </Badge>
                </div>
                <p className="text-sm text-muted-foreground">
                  Mostrar este cupom na sua vitrine (/store)
                </p>
              </div>
              <Switch
                id="show-on-store"
                checked={showOnStore}
                onCheckedChange={setShowOnStore}
              />
            </div>

            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <Label htmlFor="show-on-marketplace">Exibir no Marketplace</Label>
                  <Badge variant="outline" className="text-xs">
                    <Globe className="w-3 h-3 mr-1" />
                    Vitrine Digital
                  </Badge>
                </div>
                <p className="text-sm text-muted-foreground">
                  Disponibilizar este cupom para clientes do marketplace
                </p>
              </div>
              <Switch
                id="show-on-marketplace"
                checked={showOnMarketplace}
                onCheckedChange={setShowOnMarketplace}
              />
            </div>

            {!showOnStore && !showOnMarketplace && (
              <p className="text-xs text-amber-600 bg-amber-50 dark:bg-amber-950/30 p-2 rounded-md">
                ⚠️ Cupom privado — não será exibido publicamente. O cliente precisará digitar o código manualmente.
              </p>
            )}
          </div>

            <div className="flex justify-end gap-2 pt-4">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={isLoading} className="shadow-sm hover:shadow-md transition-all">
                {isLoading ? "Salvando..." : "Salvar"}
              </Button>
            </div>
          </form>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
};