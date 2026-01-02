import { useEffect } from "react";

interface CriticalImagePreloaderProps {
  images: string[];
  maxPreload?: number;
}

/**
 * Preloads critical above-the-fold images to improve LCP
 * Adds <link rel="preload" as="image" fetchpriority="high"> to document head
 */
export function CriticalImagePreloader({ 
  images, 
  maxPreload = 3 
}: CriticalImagePreloaderProps) {
  useEffect(() => {
    if (!images.length) return;

    const links: HTMLLinkElement[] = [];

    // Preload first N images
    images.slice(0, maxPreload).forEach((src) => {
      if (!src) return;
      
      // Check if already preloaded
      const existing = document.querySelector(`link[rel="preload"][href="${src}"]`);
      if (existing) return;

      const link = document.createElement('link');
      link.rel = 'preload';
      link.as = 'image';
      link.href = src;
      link.fetchPriority = 'high';
      
      // Add type hint for better browser handling
      if (src.includes('.webp')) {
        link.type = 'image/webp';
      } else if (src.includes('.avif')) {
        link.type = 'image/avif';
      }
      
      document.head.appendChild(link);
      links.push(link);
    });

    // Cleanup on unmount
    return () => {
      links.forEach((link) => {
        if (link.parentNode) {
          link.parentNode.removeChild(link);
        }
      });
    };
  }, [images, maxPreload]);

  return null;
}
