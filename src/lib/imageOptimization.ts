/**
 * Image optimization utilities for large banners
 */

/**
 * Generate a low-quality blur placeholder URL for Supabase Storage images
 * Returns a tiny version of the image for quick loading
 */
export function getBlurPlaceholder(url: string, width = 40): string {
  if (!url) return '';
  
  try {
    // For Supabase Storage URLs, use render endpoint with transformations
    if (url.includes('supabase.co/storage')) {
      const urlObj = new URL(url);
      
      // Check if it's already using render endpoint
      if (urlObj.pathname.includes('/render/image')) {
        urlObj.searchParams.set('width', width.toString());
        urlObj.searchParams.set('quality', '10');
        return urlObj.toString();
      }
      
      // Convert object URL to render URL
      // /storage/v1/object/public/bucket/path -> /storage/v1/render/image/public/bucket/path
      const newPath = urlObj.pathname.replace('/object/', '/render/image/');
      urlObj.pathname = newPath;
      urlObj.searchParams.set('width', width.toString());
      urlObj.searchParams.set('quality', '10');
      return urlObj.toString();
    }
    
    // For other URLs, return as-is (blur effect will be CSS-based)
    return url;
  } catch {
    return url;
  }
}

/**
 * Check if the browser supports native lazy loading
 */
export function supportsLazyLoading(): boolean {
  return 'loading' in HTMLImageElement.prototype;
}

/**
 * Preload an image and return a promise that resolves when loaded
 */
export function preloadImage(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve();
    img.onerror = reject;
    img.src = src;
  });
}
