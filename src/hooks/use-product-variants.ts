import { useState, useEffect, useMemo, useCallback } from "react";
import { getSkuForSelection, SkuSettings } from "@/lib/skuGenerator";

interface AttributeType {
  name: string;
  values: string[];
}

// New variant_settings model interface
interface VariantSettingsType {
  id?: string;
  name: string;
  values: string[];
  is_required: boolean;
  allow_multiple: boolean;
  is_addon: boolean;
  price_type: "fixed" | "per_selection";
  prices_per_value: Record<string, number>;
  // Stock control fields
  track_stock?: boolean;
  stock_per_value?: Record<string, number | null>;
  low_stock_threshold?: number;
  // NEW: Price mode - "adjustment" or "absolute"
  price_mode?: "adjustment" | "absolute";
  // NEW: Promotional discount per variation
  enable_promo?: boolean;
  promo_type?: "percentage" | "fixed_value";
  promo_per_value?: Record<string, number>;
  // NEW: Images per variation
  enable_images?: boolean;
  images_per_value?: Record<string, string>;
}

interface Variant {
  id?: string;
  sku: string;
  variant_name: string;
  attributes: any; // Accept Json type from Supabase
  stock_quantity: number | null;
  price_adjustment: number;
  image_url?: string;
  is_active: boolean;
}

interface UseProductVariantsProps {
  productHasVariants: boolean;
  variants: Variant[] | undefined;
  attributeTypes: AttributeType[];
  variantSettings?: VariantSettingsType[] | null;
  basePrice?: number; // Base product price for absolute mode calculation
  skuSettings?: SkuSettings | null; // SKU settings for automatic SKU generation
}

interface PriceCalculation {
  priceAdjustment: number;
  promoDiscount: number;
  promoPercentage: number | null;
  hasPromo: boolean;
  finalAdjustment: number;
  absolutePrice: number | null; // The absolute price if using absolute mode
}

export const useProductVariants = ({ 
  productHasVariants, 
  variants, 
  attributeTypes,
  variantSettings,
  basePrice = 0,
  skuSettings,
}: UseProductVariantsProps) => {
  // Support both single and multiple selection for regular variants
  const [selectedAttributes, setSelectedAttributes] = useState<Record<string, string | string[]>>({});
  const [selectedVariant, setSelectedVariant] = useState<Variant | null>(null);
  const [selectedAddons, setSelectedAddons] = useState<Record<string, string[]>>({});

  // Check if using new variant_settings model
  const useNewModel = useMemo(() => {
    return variantSettings && Array.isArray(variantSettings) && variantSettings.length > 0;
  }, [variantSettings]);

  // Parse variant settings for new model
  const parsedVariantSettings: VariantSettingsType[] = useMemo(() => {
    if (useNewModel && Array.isArray(variantSettings) && variantSettings.length > 0) {
      return variantSettings;
    }
    // DEFENSIVE: Ensure attributeTypes is always an array before mapping
    const safeAttributeTypes = Array.isArray(attributeTypes) ? attributeTypes : [];
    return safeAttributeTypes.map(attr => ({
      id: attr?.name || '',
      name: attr?.name || '',
      values: Array.isArray(attr?.values) ? attr.values : [],
      is_required: true,
      allow_multiple: false,
      is_addon: false,
      price_type: "fixed" as const,
      prices_per_value: {},
    }));
  }, [useNewModel, variantSettings, attributeTypes]);

  // Separate regular variants from addons (for new model)
  const regularVariantSettings = useMemo(() => 
    parsedVariantSettings.filter(v => !v.is_addon), 
    [parsedVariantSettings]
  );

  const addonSettings = useMemo(() => 
    parsedVariantSettings.filter(v => v.is_addon), 
    [parsedVariantSettings]
  );

  // Detect data inconsistency: variant_attribute_types doesn't match actual variant attributes
  const hasDataInconsistency = useMemo(() => {
    if (useNewModel) return false; // New model doesn't have this issue
    if (!productHasVariants || !variants || variants.length === 0 || attributeTypes.length === 0) {
      return false;
    }

    // Check if at least one variant has attributes matching the defined types
    const hasMatchingVariant = variants.some((variant) => {
      const variantAttrs = variant.attributes as Record<string, string>;
      if (!variantAttrs || Object.keys(variantAttrs).length === 0) return false;
      
      // Check if variant attributes contain all the defined attribute types
      return attributeTypes.every((type) => {
        const attrKey = type.name.toLowerCase();
        return variantAttrs[attrKey] !== undefined;
      });
    });

    return !hasMatchingVariant;
  }, [productHasVariants, variants, attributeTypes, useNewModel]);

  // Derive actual attribute types from existing variants when there's inconsistency
  const effectiveAttributeTypes = useMemo(() => {
    if (useNewModel) {
      // For new model, derive from variant settings
      return regularVariantSettings.map(v => ({
        name: v.name,
        values: v.values,
      }));
    }

    if (!hasDataInconsistency || !variants || variants.length === 0) {
      return attributeTypes;
    }

    // Extract actual attribute types from variants
    const attrMap = new Map<string, Set<string>>();
    
    variants.forEach((variant) => {
      const variantAttrs = variant.attributes as Record<string, string>;
      if (!variantAttrs) return;
      
      Object.entries(variantAttrs).forEach(([key, value]) => {
        if (!attrMap.has(key)) {
          attrMap.set(key, new Set());
        }
        if (value) {
          attrMap.get(key)!.add(value);
        }
      });
    });

    // Convert to AttributeType array
    return Array.from(attrMap.entries()).map(([name, values]) => ({
      name: name.charAt(0).toUpperCase() + name.slice(1), // Capitalize
      values: Array.from(values),
    }));
  }, [hasDataInconsistency, variants, attributeTypes, useNewModel, regularVariantSettings]);

  // Check if all attributes are selected
  const allAttributesSelected = useMemo(() => {
    if (!productHasVariants) return false;
    
    if (useNewModel) {
      // For new model, check required regular variants
      return regularVariantSettings
        .filter(v => v.is_required)
        .every((type) => {
          const selected = selectedAttributes[type.name.toLowerCase()] || selectedAttributes[type.name];
          // For multiple selection, at least one must be selected
          if (Array.isArray(selected)) {
            return selected.length > 0;
          }
          return !!selected;
        });
    }
    
    if (effectiveAttributeTypes.length === 0) return false;
    return effectiveAttributeTypes.every((type) => selectedAttributes[type.name.toLowerCase()]);
  }, [productHasVariants, effectiveAttributeTypes, selectedAttributes, useNewModel, regularVariantSettings]);

  // Check if all required addons are selected (new model only)
  const allRequiredAddonsSelected = useMemo(() => {
    if (!useNewModel || !productHasVariants) return true;
    
    return addonSettings
      .filter(v => v.is_required)
      .every((addon) => (selectedAddons[addon.name] || []).length > 0);
  }, [useNewModel, productHasVariants, addonSettings, selectedAddons]);

  // Calculate price with support for absolute mode and promotions
  const priceCalculation: PriceCalculation = useMemo(() => {
    if (!useNewModel) {
      return {
        priceAdjustment: selectedVariant?.price_adjustment || 0,
        promoDiscount: 0,
        promoPercentage: null,
        hasPromo: false,
        finalAdjustment: selectedVariant?.price_adjustment || 0,
        absolutePrice: null,
      };
    }

    let priceAdjustment = 0;
    let promoDiscount = 0;
    let promoPercentage: number | null = null;
    let hasPromo = false;
    let absolutePrice: number | null = null;
    let hasAbsoluteMode = false;

    // Process regular variants
    regularVariantSettings.forEach(variant => {
      const selected = selectedAttributes[variant.name] || selectedAttributes[variant.name.toLowerCase()];
      if (!selected) return;

      const priceMode = variant.price_mode || "adjustment";
      const selectedValues = Array.isArray(selected) ? selected : [selected];

      selectedValues.forEach(value => {
        const valuePrice = variant.prices_per_value?.[value] || 0;
        
        if (priceMode === "absolute" && valuePrice > 0) {
          // Absolute mode: the price IS the final price (not an adjustment)
          // For multiple absolute values, use the highest (or sum? - using highest for now)
          if (absolutePrice === null) {
            absolutePrice = valuePrice;
            hasAbsoluteMode = true;
          } else {
            absolutePrice = Math.max(absolutePrice, valuePrice);
          }
        } else {
          // Adjustment mode: add to base price
          priceAdjustment += valuePrice;
        }

        // Apply promotional discount if enabled
        if (variant.enable_promo && variant.promo_per_value?.[value]) {
          const promoValue = variant.promo_per_value[value];
          const promoType = variant.promo_type || "percentage";
          
          // Calculate base for discount
          const priceForDiscount = priceMode === "absolute" ? valuePrice : (basePrice + valuePrice);
          
          if (promoType === "percentage") {
            const discount = priceForDiscount * (promoValue / 100);
            promoDiscount += discount;
            if (!promoPercentage) promoPercentage = promoValue;
          } else {
            promoDiscount += promoValue;
          }
          hasPromo = true;
        }
      });
    });

    // Process addons (always adjustment mode)
    addonSettings.forEach(addon => {
      const selected = selectedAddons[addon.name] || [];
      selected.forEach(value => {
        const valuePrice = addon.prices_per_value?.[value] || 0;
        priceAdjustment += valuePrice;

        // Apply promo for addons too
        if (addon.enable_promo && addon.promo_per_value?.[value]) {
          const promoValue = addon.promo_per_value[value];
          const promoType = addon.promo_type || "percentage";
          
          if (promoType === "percentage") {
            promoDiscount += valuePrice * (promoValue / 100);
          } else {
            promoDiscount += promoValue;
          }
          hasPromo = true;
        }
      });
    });

    // Calculate final adjustment
    // If using absolute mode: adjustment = absolutePrice - basePrice + other adjustments - promo
    // If using adjustment mode: adjustment = priceAdjustment - promo
    let finalAdjustment: number;
    
    if (hasAbsoluteMode && absolutePrice !== null) {
      // Convert absolute price to adjustment relative to base
      finalAdjustment = (absolutePrice - basePrice) + priceAdjustment - promoDiscount;
    } else {
      finalAdjustment = priceAdjustment - promoDiscount;
    }

    return {
      priceAdjustment: hasAbsoluteMode && absolutePrice !== null ? (absolutePrice - basePrice) + priceAdjustment : priceAdjustment,
      promoDiscount,
      promoPercentage,
      hasPromo,
      finalAdjustment,
      absolutePrice,
    };
  }, [useNewModel, regularVariantSettings, addonSettings, selectedAttributes, selectedAddons, selectedVariant, basePrice]);

  // Legacy: total price adjustment (for backward compatibility)
  const totalPriceAdjustment = priceCalculation.finalAdjustment;

  // Get active variant image (for image per variation feature)
  const activeVariantImage = useMemo(() => {
    if (!useNewModel) return null;

    for (const variant of regularVariantSettings) {
      if (variant.enable_images && variant.images_per_value) {
        const selected = selectedAttributes[variant.name] || selectedAttributes[variant.name.toLowerCase()];
        if (selected && !Array.isArray(selected) && variant.images_per_value[selected]) {
          return variant.images_per_value[selected];
        }
        // For multiple selection, return first selected image
        if (Array.isArray(selected)) {
          for (const value of selected) {
            if (variant.images_per_value[value]) {
              return variant.images_per_value[value];
            }
          }
        }
      }
    }
    return null;
  }, [useNewModel, regularVariantSettings, selectedAttributes]);

  // Get SKU for selected combination (new model only)
  const selectedSku = useMemo(() => {
    if (!useNewModel || !skuSettings?.enable_sku || !allAttributesSelected) {
      return null;
    }
    return getSkuForSelection(selectedAttributes, skuSettings);
  }, [useNewModel, skuSettings, selectedAttributes, allAttributesSelected]);

  // Find matching variant when attributes change (old model only)
  useEffect(() => {
    if (useNewModel) {
      // For new model, we don't match against product_variants table
      setSelectedVariant(null);
      return;
    }

    if (!productHasVariants || !variants || variants.length === 0 || !allAttributesSelected) {
      setSelectedVariant(null);
      return;
    }

    const matchingVariant = variants.find((variant) => {
      const variantAttrs = variant.attributes as Record<string, string>;
      return effectiveAttributeTypes.every(
        (type) => variantAttrs[type.name.toLowerCase()] === selectedAttributes[type.name.toLowerCase()]
      );
    });

    setSelectedVariant(matchingVariant || null);
  }, [selectedAttributes, variants, effectiveAttributeTypes, productHasVariants, allAttributesSelected, useNewModel]);

  // Handle single selection for regular variants
  const handleAttributeChange = useCallback((attributeName: string, value: string) => {
    setSelectedAttributes((prev) => ({
      ...prev,
      [attributeName.toLowerCase()]: value,
    }));
  }, []);

  // Handle multiple selection for regular variants with allow_multiple = true
  const handleMultipleAttributeChange = useCallback((attributeName: string, value: string) => {
    setSelectedAttributes((prev) => {
      const key = attributeName.toLowerCase();
      const current = prev[key];
      
      if (Array.isArray(current)) {
        if (current.includes(value)) {
          // Remove if already selected
          return { ...prev, [key]: current.filter(v => v !== value) };
        }
        // Add to selection
        return { ...prev, [key]: [...current, value] };
      }
      
      // Initialize as array
      return { ...prev, [key]: [value] };
    });
  }, []);

  const handleAddonToggle = useCallback((addonName: string, value: string) => {
    setSelectedAddons(prev => {
      const current = prev[addonName] || [];
      if (current.includes(value)) {
        return { ...prev, [addonName]: current.filter(v => v !== value) };
      }
      return { ...prev, [addonName]: [...current, value] };
    });
  }, []);

  const resetSelection = useCallback(() => {
    setSelectedAttributes({});
    setSelectedVariant(null);
    setSelectedAddons({});
  }, []);

  return {
    selectedAttributes,
    selectedVariant,
    selectedAddons,
    allAttributesSelected,
    allRequiredAddonsSelected,
    handleAttributeChange,
    handleMultipleAttributeChange,
    handleAddonToggle,
    resetSelection,
    hasDataInconsistency,
    effectiveAttributeTypes,
    useNewModel,
    regularVariantSettings,
    addonSettings,
    totalPriceAdjustment,
    // NEW returns
    priceCalculation,
    activeVariantImage,
    selectedSku, // SKU for the selected combination
  };
};