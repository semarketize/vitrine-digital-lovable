import { useState, useEffect, useMemo } from "react";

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

  // Reset selections when product/variants change
  useEffect(() => {
    setSelectedAttributes({});
    setSelectedVariant(null);
  }, [productHasVariants, variants]);

  // Check if all attributes are selected
  const allAttributesSelected = useMemo(() => {
    if (!productHasVariants || attributeTypes.length === 0) return false;
    return attributeTypes.every((type) => selectedAttributes[type.name.toLowerCase()]);
  }, [productHasVariants, attributeTypes, selectedAttributes]);

  // Find matching variant when attributes change
  useEffect(() => {
    if (!productHasVariants || !variants || variants.length === 0 || !allAttributesSelected) {
      setSelectedVariant(null);
      return;
    }

    const matchingVariant = variants.find((variant) => {
      const variantAttrs = variant.attributes as Record<string, string>;
      return attributeTypes.every(
        (type) => variantAttrs[type.name.toLowerCase()] === selectedAttributes[type.name.toLowerCase()]
      );
    });

    setSelectedVariant(matchingVariant || null);
  }, [selectedAttributes, variants, attributeTypes, productHasVariants, allAttributesSelected]);

  const handleAttributeChange = (attributeName: string, value: string) => {
    setSelectedAttributes((prev) => ({
      ...prev,
      [attributeName.toLowerCase()]: value,
    }));
  };

  const resetSelection = () => {
    setSelectedAttributes({});
    setSelectedVariant(null);
  };

  return {
    selectedAttributes,
    selectedVariant,
    allAttributesSelected,
    handleAttributeChange,
    resetSelection,
  };
};
