import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Json } from "@/integrations/supabase/types";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { ChevronDown, Percent, DollarSign, CreditCard, Loader2, Check, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  PaymentMethods,
  PaymentMethodType,
  PaymentMethodConfig,
  PAYMENT_METHOD_LABELS,
  PAYMENT_METHOD_ICONS,
  parsePaymentMethods,
  DEFAULT_PAYMENT_METHODS,
} from "@/lib/paymentMethods";

interface PaymentMethodsEditorProps {
  storeId: string;
  initialConfig: unknown;
  onSave?: () => void;
}

interface MethodCardProps {
  method: PaymentMethodType;
  config: PaymentMethodConfig | undefined;
  onChange: (config: PaymentMethodConfig) => void;
}

const MethodCard = ({ method, config, onChange }: MethodCardProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const enabled = config?.enabled ?? false;
  const icon = PAYMENT_METHOD_ICONS[method];
  const label = PAYMENT_METHOD_LABELS[method];
  const hasDiscount = config?.discount_value && config.discount_value > 0;
  const isCredit = method === 'credit';

  const handleToggle = (checked: boolean) => {
    onChange({ ...config, enabled: checked });
  };

  const handleDiscountTypeChange = (value: 'percentage' | 'fixed' | 'none') => {
    if (value === 'none') {
      onChange({ ...config, discount_type: null, discount_value: 0 });
    } else {
      onChange({ ...config, discount_type: value, discount_value: config?.discount_value || 0 });
    }
  };

  const handleDiscountValueChange = (value: string) => {
    const numValue = parseFloat(value) || 0;
    onChange({ ...config, discount_value: numValue });
  };

  const handleDescriptionChange = (value: string) => {
    onChange({ ...config, description: value });
  };

  // Credit card specific handlers
  const handleMaxInstallmentsChange = (value: string) => {
    const numValue = parseInt(value) || 1;
    onChange({ ...config, max_installments: Math.min(Math.max(numValue, 1), 12) });
  };

  const handleMinInstallmentValueChange = (value: string) => {
    const numValue = parseFloat(value) || 0;
    onChange({ ...config, min_installment_value: numValue });
  };

  const handleMinOrderChange = (value: string) => {
    const numValue = parseFloat(value) || 0;
    onChange({ ...config, min_order_for_installments: numValue });
  };

  return (
    <Card className={cn(
      "transition-all duration-200",
      enabled ? "border-primary/30 bg-primary/5" : "opacity-70"
    )}>
      <CardHeader className="p-4 pb-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-2xl">{icon}</span>
            <div>
              <CardTitle className="text-base flex items-center gap-2">
                {label}
                {hasDiscount && enabled && (
                  <Badge variant="secondary" className="bg-green-100 text-green-700 text-[10px]">
                    <Sparkles className="w-3 h-3 mr-0.5" />
                    {config?.discount_type === 'percentage' 
                      ? `${config.discount_value}% OFF`
                      : `R$ ${config?.discount_value} OFF`
                    }
                  </Badge>
                )}
              </CardTitle>
            </div>
          </div>
          <Switch
            checked={enabled}
            onCheckedChange={handleToggle}
          />
        </div>
      </CardHeader>

      {enabled && (
        <Collapsible open={isOpen} onOpenChange={setIsOpen}>
          <CollapsibleTrigger asChild>
            <Button variant="ghost" size="sm" className="w-full justify-center gap-1 text-xs text-muted-foreground">
              {isOpen ? "Fechar configurações" : "Configurar opções"}
              <ChevronDown className={cn("w-4 h-4 transition-transform", isOpen && "rotate-180")} />
            </Button>
          </CollapsibleTrigger>
          
          <CollapsibleContent>
            <CardContent className="pt-2 pb-4 space-y-4">
              <Separator />

              {/* Discount Configuration */}
              <div className="space-y-3">
                <Label className="text-sm font-medium">Desconto neste método</Label>
                <RadioGroup
                  value={config?.discount_type || 'none'}
                  onValueChange={(v) => handleDiscountTypeChange(v as 'percentage' | 'fixed' | 'none')}
                  className="flex gap-4"
                >
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="none" id={`${method}-none`} />
                    <Label htmlFor={`${method}-none`} className="text-sm cursor-pointer">Sem desconto</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="percentage" id={`${method}-percent`} />
                    <Label htmlFor={`${method}-percent`} className="text-sm cursor-pointer flex items-center gap-1">
                      <Percent className="w-3 h-3" /> Porcentagem
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="fixed" id={`${method}-fixed`} />
                    <Label htmlFor={`${method}-fixed`} className="text-sm cursor-pointer flex items-center gap-1">
                      <DollarSign className="w-3 h-3" /> Valor fixo
                    </Label>
                  </div>
                </RadioGroup>

                {config?.discount_type && (
                  <div className="flex items-center gap-2">
                    <span className="text-muted-foreground">
                      {config.discount_type === 'percentage' ? '%' : 'R$'}
                    </span>
                    <Input
                      type="number"
                      min="0"
                      max={config.discount_type === 'percentage' ? 100 : 10000}
                      step={config.discount_type === 'percentage' ? 1 : 0.01}
                      value={config.discount_value || ''}
                      onChange={(e) => handleDiscountValueChange(e.target.value)}
                      className="w-24"
                      placeholder="0"
                    />
                    <span className="text-sm text-muted-foreground">
                      {config.discount_type === 'percentage' ? 'de desconto' : 'de desconto'}
                    </span>
                  </div>
                )}
              </div>

              {/* Credit Card Specific Options */}
              {isCredit && (
                <>
                  <Separator />
                  <div className="space-y-3">
                    <Label className="text-sm font-medium flex items-center gap-2">
                      <CreditCard className="w-4 h-4" />
                      Parcelamento
                    </Label>
                    
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="space-y-1.5">
                        <Label className="text-xs text-muted-foreground">Máx. parcelas</Label>
                        <Input
                          type="number"
                          min="1"
                          max="12"
                          value={config?.max_installments || ''}
                          onChange={(e) => handleMaxInstallmentsChange(e.target.value)}
                          placeholder="6"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs text-muted-foreground">Valor mín. parcela</Label>
                        <Input
                          type="number"
                          min="0"
                          step="0.01"
                          value={config?.min_installment_value || ''}
                          onChange={(e) => handleMinInstallmentValueChange(e.target.value)}
                          placeholder="50,00"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs text-muted-foreground">Pedido mín. para parcelar</Label>
                        <Input
                          type="number"
                          min="0"
                          step="0.01"
                          value={config?.min_order_for_installments || ''}
                          onChange={(e) => handleMinOrderChange(e.target.value)}
                          placeholder="100,00"
                        />
                      </div>
                    </div>
                  </div>
                </>
              )}

              {/* Description/Instructions */}
              <Separator />
              <div className="space-y-2">
                <Label className="text-sm font-medium">Observações (opcional)</Label>
                <Input
                  value={config?.description || ''}
                  onChange={(e) => handleDescriptionChange(e.target.value)}
                  placeholder={method === 'pix' ? 'Ex: Chave PIX: email@loja.com' : 'Informações adicionais'}
                  maxLength={100}
                />
                <p className="text-[10px] text-muted-foreground">
                  Esta informação aparece para o cliente no checkout
                </p>
              </div>
            </CardContent>
          </CollapsibleContent>
        </Collapsible>
      )}
    </Card>
  );
};

export const PaymentMethodsEditor = ({ storeId, initialConfig, onSave }: PaymentMethodsEditorProps) => {
  const [config, setConfig] = useState<PaymentMethods>(() => parsePaymentMethods(initialConfig));
  const [isSaving, setIsSaving] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);

  const methodOrder: PaymentMethodType[] = ['pix', 'credit', 'debit', 'boleto', 'money'];

  useEffect(() => {
    setConfig(parsePaymentMethods(initialConfig));
    setHasChanges(false);
  }, [initialConfig]);

  const handleMethodChange = (method: PaymentMethodType, methodConfig: PaymentMethodConfig) => {
    setConfig(prev => ({
      ...prev,
      [method]: methodConfig,
    }));
    setHasChanges(true);
  };

  const handleSave = async () => {
    setIsSaving(true);

    try {
      const { error } = await supabase
        .from('stores')
        .update({ payment_methods: config as unknown as Json })
        .eq('id', storeId);

      if (error) throw error;

      toast.success("Métodos de pagamento salvos!");
      setHasChanges(false);
      onSave?.();
    } catch (error: any) {
      console.error('Error saving payment methods:', error);
      toast.error("Erro ao salvar: " + error.message);
    } finally {
      setIsSaving(false);
    }
  };

  const enabledCount = Object.values(config).filter(c => c?.enabled).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold">Formas de Pagamento</h3>
          <p className="text-sm text-muted-foreground">
            Configure quais métodos você aceita e defina descontos
          </p>
        </div>
        <Badge variant="outline" className="text-xs">
          {enabledCount} ativo(s)
        </Badge>
      </div>

      {/* Method Cards */}
      <div className="space-y-3">
        {methodOrder.map(method => (
          <MethodCard
            key={method}
            method={method}
            config={config[method]}
            onChange={(methodConfig) => handleMethodChange(method, methodConfig)}
          />
        ))}
      </div>

      {/* Save Button */}
      <div className="flex justify-end pt-4">
        <Button
          onClick={handleSave}
          disabled={isSaving || !hasChanges}
          className="min-w-[140px]"
        >
          {isSaving ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin mr-2" />
              Salvando...
            </>
          ) : hasChanges ? (
            "Salvar alterações"
          ) : (
            <>
              <Check className="w-4 h-4 mr-2" />
              Salvo
            </>
          )}
        </Button>
      </div>
    </div>
  );
};
