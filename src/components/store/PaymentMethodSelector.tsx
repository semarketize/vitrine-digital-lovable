import { useState, useEffect, useMemo, useRef } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { cn } from "@/lib/utils";
import { Sparkles, CreditCard, Info } from "lucide-react";
import {
  PaymentMethods,
  PaymentMethodType,
  PAYMENT_METHOD_LABELS,
  parsePaymentMethods,
  getEnabledMethods,
  calculatePaymentDiscount,
  calculateInstallments,
  formatCurrencyBR,
} from "@/lib/paymentMethods";

// Ícones de pagamento como imagens
import moneyIcon from "@/assets/money.webp";
import boletoIcon from "@/assets/boleto.webp";
import pixIcon from "@/assets/pix.webp";
import cartaoIcon from "@/assets/cartao.webp";

const PAYMENT_ICON_IMAGES: Record<PaymentMethodType, string> = {
  money: moneyIcon,
  boleto: boletoIcon,
  pix: pixIcon,
  credit: cartaoIcon,
  debit: cartaoIcon,
};

interface PaymentMethodSelectorProps {
  paymentConfig: unknown;
  subtotal: number;
  selectedMethod: PaymentMethodType | null;
  onMethodChange: (method: PaymentMethodType, discount: number) => void;
}

export const PaymentMethodSelector = ({
  paymentConfig,
  subtotal,
  selectedMethod,
  onMethodChange,
}: PaymentMethodSelectorProps) => {
  // Memoize config and enabledMethods to prevent unnecessary recalculations
  const config = useMemo(() => parsePaymentMethods(paymentConfig), [paymentConfig]);
  const enabledMethods = useMemo(() => getEnabledMethods(config), [config]);
  
  // Track if we've already auto-selected to prevent re-runs
  const hasAutoSelected = useRef(false);

  // Auto-select first method ONLY if none selected and we haven't auto-selected yet
  useEffect(() => {
    if (!selectedMethod && enabledMethods.length > 0 && !hasAutoSelected.current) {
      hasAutoSelected.current = true;
      const firstMethod = enabledMethods[0];
      const discount = calculatePaymentDiscount(subtotal, firstMethod, config);
      onMethodChange(firstMethod, discount);
    }
    // Reset the flag if selectedMethod becomes null (cart cleared, etc.)
    if (selectedMethod === null) {
      hasAutoSelected.current = false;
    }
  }, [enabledMethods, selectedMethod, subtotal, config, onMethodChange]);

  const handleSelect = (method: PaymentMethodType) => {
    const discount = calculatePaymentDiscount(subtotal, method, config);
    onMethodChange(method, discount);
  };

  if (enabledMethods.length === 0) {
    return null;
  }

  // If only one method, show it as info (no selection needed)
  if (enabledMethods.length === 1) {
    const method = enabledMethods[0];
    const methodConfig = config[method];
    const discount = calculatePaymentDiscount(subtotal, method, config);
    const hasDiscount = discount > 0;

    return (
      <div className="space-y-2">
        <Label className="text-sm font-medium">Forma de Pagamento</Label>
        <div className="flex items-center gap-2 p-3 rounded-lg bg-muted/50">
          <img src={PAYMENT_ICON_IMAGES[method]} alt="" className="w-5 h-5 opacity-80" />
          <span className="font-medium">{PAYMENT_METHOD_LABELS[method]}</span>
          {hasDiscount && (
            <Badge className="bg-green-100 text-green-700 text-[10px] ml-auto">
              <Sparkles className="w-3 h-3 mr-0.5" />
              {methodConfig?.discount_type === 'percentage'
                ? `${methodConfig.discount_value}% OFF`
                : `R$ ${formatCurrencyBR(discount)} OFF`
              }
            </Badge>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <Label className="text-sm font-medium">Forma de Pagamento</Label>
      
      <RadioGroup
        value={selectedMethod || ''}
        onValueChange={(v) => handleSelect(v as PaymentMethodType)}
        className="space-y-2"
      >
        {enabledMethods.map((method) => {
          const methodConfig = config[method];
          const discount = calculatePaymentDiscount(subtotal, method, config);
          const hasDiscount = discount > 0;
          const isSelected = selectedMethod === method;
          const isCredit = method === 'credit';
          const installments = isCredit ? calculateInstallments(subtotal, methodConfig) : [];
          const maxInstallments = installments.length > 0 ? installments[installments.length - 1] : null;

          return (
            <div
              key={method}
              className={cn(
                "relative rounded-lg border-2 transition-all duration-200 cursor-pointer",
                isSelected
                  ? "border-primary bg-primary/5 shadow-sm"
                  : "border-border hover:border-primary/50 hover:bg-muted/30"
              )}
              onClick={() => handleSelect(method)}
            >
              <div className="flex items-start gap-3 p-3">
                <RadioGroupItem
                  value={method}
                  id={`payment-${method}`}
                  className="mt-1"
                />
                
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <img src={PAYMENT_ICON_IMAGES[method]} alt="" className="w-5 h-5 opacity-80" />
                    <Label
                      htmlFor={`payment-${method}`}
                      className="font-medium cursor-pointer"
                    >
                      {PAYMENT_METHOD_LABELS[method]}
                    </Label>
                    
                    {hasDiscount && (
                      <Badge className="bg-green-100 text-green-700 dark:bg-green-900/50 dark:text-green-400 text-[10px] shrink-0">
                        <Sparkles className="w-3 h-3 mr-0.5" />
                        {methodConfig?.discount_type === 'percentage'
                          ? `${methodConfig.discount_value}% OFF`
                          : `R$ ${formatCurrencyBR(methodConfig?.discount_value || 0)} OFF`
                        }
                      </Badge>
                    )}
                  </div>

                  {/* Discount savings message */}
                  {hasDiscount && (
                    <p className="text-xs text-green-600 dark:text-green-400 mt-1">
                      Você economiza R$ {formatCurrencyBR(discount)}
                    </p>
                  )}

                  {/* Credit card installments info */}
                  {isCredit && maxInstallments && maxInstallments.installments > 1 && (
                    <div className="flex items-center gap-1 mt-1 text-xs text-muted-foreground">
                      <CreditCard className="w-3 h-3" />
                      <span>
                        Em até {maxInstallments.installments}x de R$ {formatCurrencyBR(maxInstallments.value)}
                        {methodConfig?.installment_description && ` ${methodConfig.installment_description}`}
                      </span>
                    </div>
                  )}

                  {/* Description/instructions */}
                  {methodConfig?.description && (
                    <p className="text-[11px] text-muted-foreground mt-1 flex items-start gap-1">
                      <Info className="w-3 h-3 mt-0.5 shrink-0" />
                      {methodConfig.description}
                    </p>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </RadioGroup>
    </div>
  );
};
