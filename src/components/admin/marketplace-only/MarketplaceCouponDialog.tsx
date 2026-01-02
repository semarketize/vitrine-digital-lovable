import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Percent, DollarSign, Calendar, Globe, Store, MapPin } from "lucide-react";
import { cn } from "@/lib/utils";
import { useMarketplaceProfile } from "@/hooks/useMarketplaceProfile";
import { toast } from "sonner";

interface MarketplaceCouponDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  profileId?: string;
}

export function MarketplaceCouponDialog({
  open,
  onOpenChange,
  profileId,
}: MarketplaceCouponDialogProps) {
  const { createCoupon } = useMarketplaceProfile();
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const [formData, setFormData] = useState({
    code: "",
    description: "",
    discount_type: "percentage" as "percentage" | "fixed",
    discount_value: "",
    min_order_value: "",
    max_uses: "",
    end_date: "",
    usage_type: "in_store" as "online" | "in_store" | "both",
  });

  const resetForm = () => {
    setFormData({
      code: "",
      description: "",
      discount_type: "percentage",
      discount_value: "",
      min_order_value: "",
      max_uses: "",
      end_date: "",
      usage_type: "in_store",
    });
  };

  const handleSubmit = async () => {
    if (!formData.code) {
      toast.error("Digite o código do cupom");
      return;
    }
    if (!formData.discount_value) {
      toast.error("Digite o valor do desconto");
      return;
    }

    setIsSubmitting(true);
    try {
      await createCoupon({
        code: formData.code.toUpperCase().replace(/\s/g, ''),
        description: formData.description || null,
        discount_type: formData.discount_type,
        discount_value: parseFloat(formData.discount_value),
        min_order_value: formData.min_order_value ? parseFloat(formData.min_order_value) : null,
        max_uses: formData.max_uses ? parseInt(formData.max_uses) : null,
        end_date: formData.end_date ? new Date(formData.end_date).toISOString() : null,
        usage_type: formData.usage_type,
      });
      
      resetForm();
      onOpenChange(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) resetForm(); onOpenChange(o); }}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Criar Cupom de Desconto</DialogTitle>
          <DialogDescription>
            Configure um novo cupom para seus clientes
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Code */}
          <div className="space-y-2">
            <Label htmlFor="code">Código do Cupom *</Label>
            <Input
              id="code"
              placeholder="Ex: DESCONTO10"
              className="uppercase font-mono"
              value={formData.code}
              onChange={e => setFormData(f => ({ ...f, code: e.target.value }))}
            />
            <p className="text-xs text-muted-foreground">
              Código que o cliente irá usar (sem espaços)
            </p>
          </div>

          {/* Description */}
          <div className="space-y-2">
            <Label htmlFor="description">Descrição (opcional)</Label>
            <Textarea
              id="description"
              rows={2}
              placeholder="Ex: Cupom de boas-vindas para novos clientes"
              value={formData.description}
              onChange={e => setFormData(f => ({ ...f, description: e.target.value }))}
            />
          </div>

          {/* Discount Type */}
          <div className="space-y-2">
            <Label>Tipo de Desconto *</Label>
            <RadioGroup
              value={formData.discount_type}
              onValueChange={(v) => setFormData(f => ({ ...f, discount_type: v as any }))}
              className="flex gap-4"
            >
              <Label
                htmlFor="type-percent"
                className={`flex items-center gap-2 p-3 border rounded-lg cursor-pointer flex-1 ${
                  formData.discount_type === 'percentage' ? 'border-primary bg-primary/5' : ''
                }`}
              >
                <RadioGroupItem value="percentage" id="type-percent" />
                <Percent className="w-4 h-4" />
                Porcentagem
              </Label>
              <Label
                htmlFor="type-fixed"
                className={`flex items-center gap-2 p-3 border rounded-lg cursor-pointer flex-1 ${
                  formData.discount_type === 'fixed' ? 'border-primary bg-primary/5' : ''
                }`}
              >
                <RadioGroupItem value="fixed" id="type-fixed" />
                <DollarSign className="w-4 h-4" />
                Valor Fixo
              </Label>
            </RadioGroup>
          </div>

          {/* Discount Value */}
          <div className="space-y-2">
            <Label htmlFor="discount_value">
              Valor do Desconto *
            </Label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                {formData.discount_type === 'percentage' ? '%' : 'R$'}
              </span>
              <Input
                id="discount_value"
                type="number"
                step={formData.discount_type === 'percentage' ? '1' : '0.01'}
                min="0"
                max={formData.discount_type === 'percentage' ? '100' : undefined}
                className="pl-10"
                placeholder="0"
                value={formData.discount_value}
                onChange={e => setFormData(f => ({ ...f, discount_value: e.target.value }))}
              />
            </div>
          </div>

          {/* Min Order Value */}
          <div className="space-y-2">
            <Label htmlFor="min_order">Valor Mínimo do Pedido (opcional)</Label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">R$</span>
              <Input
                id="min_order"
                type="number"
                step="0.01"
                min="0"
                className="pl-10"
                placeholder="0,00"
                value={formData.min_order_value}
                onChange={e => setFormData(f => ({ ...f, min_order_value: e.target.value }))}
              />
            </div>
          </div>

          {/* Max Uses */}
          <div className="space-y-2">
            <Label htmlFor="max_uses">Limite de Usos (opcional)</Label>
            <Input
              id="max_uses"
              type="number"
              min="1"
              placeholder="Ilimitado"
              value={formData.max_uses}
              onChange={e => setFormData(f => ({ ...f, max_uses: e.target.value }))}
            />
          </div>

          {/* End Date */}
          <div className="space-y-2">
            <Label htmlFor="end_date">Data de Expiração (opcional)</Label>
            <div className="relative">
              <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                id="end_date"
                type="date"
                className="pl-10"
                value={formData.end_date}
                onChange={e => setFormData(f => ({ ...f, end_date: e.target.value }))}
              />
            </div>
          </div>

          {/* Usage Type */}
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-muted-foreground" />
              <Label>Onde o cupom pode ser usado</Label>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setFormData(f => ({ ...f, usage_type: "online" }))}
                className={cn(
                  "p-2.5 rounded-lg border text-center transition-all",
                  formData.usage_type === "online" 
                    ? "border-primary bg-primary/5 ring-1 ring-primary" 
                    : "border-border hover:border-primary/50"
                )}
              >
                <Globe className="w-4 h-4 mx-auto mb-1 text-blue-600" />
                <span className="text-xs font-medium">Online</span>
              </button>
              
              <button
                type="button"
                onClick={() => setFormData(f => ({ ...f, usage_type: "in_store" }))}
                className={cn(
                  "p-2.5 rounded-lg border text-center transition-all",
                  formData.usage_type === "in_store" 
                    ? "border-primary bg-primary/5 ring-1 ring-primary" 
                    : "border-border hover:border-primary/50"
                )}
              >
                <Store className="w-4 h-4 mx-auto mb-1 text-green-600" />
                <span className="text-xs font-medium">Presencial</span>
              </button>
              
              <button
                type="button"
                onClick={() => setFormData(f => ({ ...f, usage_type: "both" }))}
                className={cn(
                  "p-2.5 rounded-lg border text-center transition-all",
                  formData.usage_type === "both" 
                    ? "border-primary bg-primary/5 ring-1 ring-primary" 
                    : "border-border hover:border-primary/50"
                )}
              >
                <div className="flex items-center justify-center gap-0.5 mb-1">
                  <Globe className="w-3 h-3 text-blue-600" />
                  <span className="text-[10px] text-muted-foreground">+</span>
                  <Store className="w-3 h-3 text-green-600" />
                </div>
                <span className="text-xs font-medium">Ambos</span>
              </button>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button onClick={handleSubmit} disabled={isSubmitting}>
            {isSubmitting ? "Criando..." : "Criar Cupom"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
