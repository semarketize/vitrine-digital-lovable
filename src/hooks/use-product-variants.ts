import { useState, useEffect, useMemo, useCallback } from "react";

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
}

export const useProductVariants = ({ 
  productHasVariants, 
  variants, 
  attributeTypes,
  variantSettings,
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
    if (useNewModel && variantSettings) {
      return variantSettings;
    }
    // Convert old attributeTypes to new format
    return attributeTypes.map(attr => ({
      id: attr.name,
      name: attr.name,
      values: attr.values || [],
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

  // Calculate total price adjustment (new model)
  const totalPriceAdjustment = useMemo(() => {
    if (!useNewModel) {
      return selectedVariant?.price_adjustment || 0;
    }

    let total = 0;

    // Add prices from regular variants (support both single and multiple selection)
    regularVariantSettings.forEach(variant => {
      const selected = selectedAttributes[variant.name] || selectedAttributes[variant.name.toLowerCase()];
      if (selected && variant.prices_per_value) {
        if (Array.isArray(selected)) {
          // Multiple selection: sum all selected values
          selected.forEach(value => {
            if (variant.prices_per_value[value]) {
              total += variant.prices_per_value[value];
            }
          });
        } else if (variant.prices_per_value[selected]) {
          // Single selection
          total += variant.prices_per_value[selected];
        }
      }
    });

    // Add prices from addons
    addonSettings.forEach(addon => {
      const selected = selectedAddons[addon.name] || [];
      selected.forEach(value => {
        if (addon.prices_per_value && addon.prices_per_value[value]) {
          total += addon.prices_per_value[value];
        }
      });
    });

    return total;
  }, [useNewModel, regularVariantSettings, addonSettings, selectedAttributes, selectedAddons, selectedVariant]);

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
  };
};
