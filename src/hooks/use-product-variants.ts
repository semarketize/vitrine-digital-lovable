import { useState, useEffect, useMemo, useCallback } from "react";

interface AttributeType {
  name: string;
  values: string[];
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
}

export const useProductVariants = ({ 
  productHasVariants, 
  variants, 
  attributeTypes 
}: UseProductVariantsProps) => {
  const [selectedAttributes, setSelectedAttributes] = useState<Record<string, string>>({});
  const [selectedVariant, setSelectedVariant] = useState<Variant | null>(null);

  // Detect data inconsistency: variant_attribute_types doesn't match actual variant attributes
  const hasDataInconsistency = useMemo(() => {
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
  }, [productHasVariants, variants, attributeTypes]);

  // Derive actual attribute types from existing variants when there's inconsistency
  const effectiveAttributeTypes = useMemo(() => {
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
  }, [hasDataInconsistency, variants, attributeTypes]);

  // Check if all attributes are selected
  const allAttributesSelected = useMemo(() => {
    if (!productHasVariants || effectiveAttributeTypes.length === 0) return false;
    return effectiveAttributeTypes.every((type) => selectedAttributes[type.name.toLowerCase()]);
  }, [productHasVariants, effectiveAttributeTypes, selectedAttributes]);

  // Find matching variant when attributes change
  useEffect(() => {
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
  }, [selectedAttributes, variants, effectiveAttributeTypes, productHasVariants, allAttributesSelected]);

  const handleAttributeChange = useCallback((attributeName: string, value: string) => {
    setSelectedAttributes((prev) => ({
      ...prev,
      [attributeName.toLowerCase()]: value,
    }));
  }, []);

  const resetSelection = useCallback(() => {
    setSelectedAttributes({});
    setSelectedVariant(null);
  }, []);

  return {
    selectedAttributes,
    selectedVariant,
    allAttributesSelected,
    handleAttributeChange,
    resetSelection,
    hasDataInconsistency,
    effectiveAttributeTypes,
  };
};
