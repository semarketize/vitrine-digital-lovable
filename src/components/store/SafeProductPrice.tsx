import React from "react";

interface SafeProductPriceProps {
  currentPrice: number | null | undefined;
  originalPrice?: number | null;
  showDiscount?: boolean;
  className?: string;
}

/**
 * Safe component to render product prices
 * Handles null/undefined/NaN values gracefully
 */
export function SafeProductPrice({
  currentPrice,
  originalPrice,
  showDiscount = true,
  className = "",
}: SafeProductPriceProps) {
  // Safe price formatting
  const formatPrice = (price: number | null | undefined): string => {
    if (price === null || price === undefined || isNaN(price)) {
      return "0.00";
    }
    return price.toFixed(2);
  };

  const hasDiscount =
    showDiscount &&
    originalPrice !== null &&
    originalPrice !== undefined &&
    !isNaN(originalPrice) &&
    currentPrice !== null &&
    currentPrice !== undefined &&
    !isNaN(currentPrice) &&
    originalPrice > currentPrice;

  return (
    <div className={`flex items-baseline gap-1.5 ${className}`}>
      <span className="text-sm font-semibold text-green-600 dark:text-green-500">
        R$ {formatPrice(currentPrice)}
      </span>
      {hasDiscount && (
        <span className="text-xs text-muted-foreground line-through">
          R$ {formatPrice(originalPrice)}
        </span>
      )}
    </div>
  );
}
