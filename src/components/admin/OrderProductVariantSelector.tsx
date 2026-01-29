import { useMemo } from "react";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { formatCurrency } from "@/lib/utils";
import { cn } from "@/lib/utils";

interface VariantSettingsType {
  id?: string;
  name: string;
  values: string[];
  is_required: boolean;
  allow_multiple: boolean;
  is_addon: boolean;
  price_type: "fixed" | "per_selection";
  prices_per_value: Record<string, number>;
  track_stock?: boolean;
  stock_per_value?: Record<string, number | null>;
}

interface ProductVariant {
  id: string;
  sku: string;
  variant_name: string;
  attributes: Record<string, string>;
  stock_quantity: number | null;
  price_adjustment: number;
  is_active: boolean;
}

interface Product {
  id: string;
  name: string;
  current_price: number;
  has_variants: boolean;
  variant_attribute_types: Array<{ name: string; values: string[] }> | null;
  variant_settings: VariantSettingsType[] | null;
  product_variants?: ProductVariant[];
}

export interface VariantSelection {
  variants: Record<string, string | string[]>;
  addons: Record<string, string[]>;
  variantId: string | null;
  variantName: string;
  priceAdjustment: number;
  isComplete: boolean;
}

interface OrderProductVariantSelectorProps {
  product: Product;
  selectedVariants: Record<string, string | string[]>;
  selectedAddons: Record<string, string[]>;
  onVariantChange: (name: string, value: string, allowMultiple: boolean) => void;
  onAddonChange: (name: string, value: string) => void;
}

export const OrderProductVariantSelector = ({
  product,
  selectedVariants,
  selectedAddons,
  onVariantChange,
  onAddonChange,
}: OrderProductVariantSelectorProps) => {
  // Determine which model is in use
  const useNewModel = useMemo(() => {
    return product.variant_settings && 
           Array.isArray(product.variant_settings) && 
           product.variant_settings.length > 0;
  }, [product.variant_settings]);

  // Parse settings based on model
  const parsedSettings = useMemo((): VariantSettingsType[] => {
    if (useNewModel && product.variant_settings) {
      return product.variant_settings;
    }
    // Convert old model - DEFENSIVO: verificar Array.isArray()
    if (product.variant_attribute_types && Array.isArray(product.variant_attribute_types)) {
      return product.variant_attribute_types.map(attr => ({
        id: attr.name,
        name: attr.name,
        values: attr.values || [],
        is_required: true,
        allow_multiple: false,
        is_addon: false,
        price_type: "fixed" as const,
        prices_per_value: {},
      }));
    }
    return [];
  }, [useNewModel, product.variant_settings, product.variant_attribute_types]);

  // Separate regular variants from addons
  const regularVariants = useMemo(() => 
    parsedSettings.filter(v => !v.is_addon), 
    [parsedSettings]
  );

  const addons = useMemo(() => 
    parsedSettings.filter(v => v.is_addon), 
    [parsedSettings]
  );

  // Find matching variant for old model
  const matchedVariant = useMemo(() => {
    if (useNewModel || !product.product_variants?.length) return null;
    
    const allSelected = regularVariants.every(v => {
      const key = v.name.toLowerCase();
      return selectedVariants[key] || selectedVariants[v.name];
    });
    
    if (!allSelected) return null;

    return product.product_variants.find(variant => {
      const attrs = variant.attributes as Record<string, string>;
      return regularVariants.every(v => {
        const key = v.name.toLowerCase();
        const selectedValue = selectedVariants[key] || selectedVariants[v.name];
        return attrs[key] === selectedValue;
      });
    });
  }, [useNewModel, product.product_variants, regularVariants, selectedVariants]);

  // Calculate total price adjustment
  const priceAdjustment = useMemo(() => {
    if (!useNewModel) {
      return matchedVariant?.price_adjustment || 0;
    }

    let total = 0;
    
    // Regular variants
    regularVariants.forEach(variant => {
      const selected = selectedVariants[variant.name] || selectedVariants[variant.name.toLowerCase()];
      if (selected && variant.prices_per_value) {
        if (Array.isArray(selected)) {
          selected.forEach(value => {
            if (variant.prices_per_value[value]) {
              total += variant.prices_per_value[value];
            }
          });
        } else if (variant.prices_per_value[selected]) {
          total += variant.prices_per_value[selected];
        }
      }
    });

    // Addons
    addons.forEach(addon => {
      const selected = selectedAddons[addon.name] || [];
      selected.forEach(value => {
        if (addon.prices_per_value?.[value]) {
          total += addon.prices_per_value[value];
        }
      });
    });

    return total;
  }, [useNewModel, regularVariants, addons, selectedVariants, selectedAddons, matchedVariant]);

  if (parsedSettings.length === 0) return null;

  return (
    <div className="space-y-4 pl-4 border-l-2 border-primary/20 mt-2">
      {/* Regular Variants */}
      {regularVariants.map((variant) => {
        const selectedValue = selectedVariants[variant.name] || selectedVariants[variant.name.toLowerCase()];
        
        return (
          <div key={variant.name} className="space-y-2">
            <Label className="flex items-center gap-2">
              {variant.name}
              {variant.is_required && (
                <Badge variant="outline" className="text-xs">Obrigatório</Badge>
              )}
            </Label>
            
            {variant.allow_multiple ? (
              // Multiple selection with checkboxes
              <div className="flex flex-wrap gap-2">
                {variant.values.map((value) => {
                  const isSelected = Array.isArray(selectedValue) && selectedValue.includes(value);
                  const price = variant.prices_per_value?.[value];
                  
                  return (
                    <div
                      key={value}
                      className={cn(
                        "flex items-center gap-2 px-3 py-1.5 border rounded-md cursor-pointer transition-all",
                        isSelected 
                          ? "border-primary bg-primary/5" 
                          : "border-border hover:border-primary/50"
                      )}
                      onClick={() => onVariantChange(variant.name, value, true)}
                    >
                      <Checkbox checked={isSelected} />
                      <span className="text-sm">{value}</span>
                      {price !== undefined && price !== 0 && (
                        <span className={cn(
                          "text-xs",
                          price > 0 ? "text-orange-600" : "text-green-600"
                        )}>
                          {price > 0 ? `+${formatCurrency(price)}` : formatCurrency(price)}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              // Single selection with radio buttons
              <RadioGroup
                value={typeof selectedValue === 'string' ? selectedValue : ''}
                onValueChange={(val) => onVariantChange(variant.name, val, false)}
                className="flex flex-wrap gap-2"
              >
                {variant.values.map((value) => {
                  const price = variant.prices_per_value?.[value];
                  const isSelected = selectedValue === value;
                  
                  return (
                    <div
                      key={value}
                      className={cn(
                        "flex items-center gap-2 px-3 py-1.5 border rounded-md cursor-pointer transition-all",
                        isSelected 
                          ? "border-primary bg-primary/5" 
                          : "border-border hover:border-primary/50"
                      )}
                      onClick={() => onVariantChange(variant.name, value, false)}
                    >
                      <RadioGroupItem value={value} id={`${variant.name}-${value}`} />
                      <span className="text-sm">{value}</span>
                      {price !== undefined && price !== 0 && (
                        <span className={cn(
                          "text-xs",
                          price > 0 ? "text-orange-600" : "text-green-600"
                        )}>
                          {price > 0 ? `+${formatCurrency(price)}` : formatCurrency(price)}
                        </span>
                      )}
                    </div>
                  );
                })}
              </RadioGroup>
            )}
          </div>
        );
      })}

      {/* Addons */}
      {addons.length > 0 && (
        <div className="pt-2 border-t">
          <p className="text-xs text-muted-foreground mb-2">Adicionais</p>
          {addons.map((addon) => {
            const selected = selectedAddons[addon.name] || [];
            
            return (
              <div key={addon.name} className="space-y-2">
                <Label className="flex items-center gap-2">
                  {addon.name}
                  {addon.is_required && (
                    <Badge variant="outline" className="text-xs">Obrigatório</Badge>
                  )}
                </Label>
                <div className="flex flex-wrap gap-2">
                  {addon.values.map((value) => {
                    const isSelected = selected.includes(value);
                    const price = addon.prices_per_value?.[value];
                    
                    return (
                      <div
                        key={value}
                        className={cn(
                          "flex items-center gap-2 px-3 py-1.5 border rounded-md cursor-pointer transition-all",
                          isSelected 
                            ? "border-primary bg-primary/5" 
                            : "border-border hover:border-primary/50"
                        )}
                        onClick={() => onAddonChange(addon.name, value)}
                      >
                        <Checkbox checked={isSelected} />
                        <span className="text-sm">{value}</span>
                        {price !== undefined && price !== 0 && (
                          <span className={cn(
                            "text-xs",
                            price > 0 ? "text-orange-600" : "text-green-600"
                          )}>
                            {price > 0 ? `+${formatCurrency(price)}` : formatCurrency(price)}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Price adjustment summary */}
      {priceAdjustment !== 0 && (
        <div className={cn(
          "text-sm font-medium",
          priceAdjustment > 0 ? "text-orange-600" : "text-green-600"
        )}>
          Ajuste de preço: {priceAdjustment > 0 ? '+' : ''}{formatCurrency(priceAdjustment)}
        </div>
      )}
    </div>
  );
};
