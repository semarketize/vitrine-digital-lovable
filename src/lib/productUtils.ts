/**
 * Utility functions for product image management
 */

interface ProductImage {
  id?: string;
  image_url: string;
  order_position?: number | null;
}

/**
 * Sort product images by order_position (ascending)
 * Images with lower order_position appear first
 */
export function sortProductImages<T extends ProductImage>(images: T[]): T[] {
  if (!images || !Array.isArray(images) || images.length === 0) return [];
  return [...images].sort((a, b) => (a.order_position ?? 0) - (b.order_position ?? 0));
}

/**
 * Get the primary (first) image URL from a product
 * Sorts images by order_position and returns the first one
 */
export function getPrimaryImageUrl(images: ProductImage[] | undefined | null): string {
  if (!images || images.length === 0) return "";
  const sorted = sortProductImages(images);
  return sorted[0]?.image_url || "";
}

/**
 * Get the primary image URL from a product object that has product_images array
 */
export function getProductPrimaryImage(product: { product_images?: ProductImage[] } | null | undefined): string {
  return getPrimaryImageUrl(product?.product_images);
}
