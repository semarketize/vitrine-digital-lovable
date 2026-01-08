import { useEffect } from "react";

type ImageSource = string | { desktop: string; mobile?: string | null };

interface CriticalImagePreloaderProps {
  images: ImageSource[];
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

    const createPreloadLink = (src: string, media?: string) => {
      if (!src) return;
      
      // Check if already preloaded
      const selector = media 
        ? `link[rel="preload"][href="${src}"][media="${media}"]`
        : `link[rel="preload"][href="${src}"]`;
      const existing = document.querySelector(selector);
      if (existing) return;

      const link = document.createElement('link');
      link.rel = 'preload';
      link.as = 'image';
      link.href = src;
      link.fetchPriority = 'high';
      
      if (media) {
        link.media = media;
      }
      
      // Add type hint for better browser handling
      if (src.includes('.webp')) {
        link.type = 'image/webp';
      } else if (src.includes('.avif')) {
        link.type = 'image/avif';
      }
      
      document.head.appendChild(link);
      links.push(link);
    };

    // Preload first N images
    images.slice(0, maxPreload).forEach((source) => {
      if (!source) return;
      
      if (typeof source === 'string') {
        createPreloadLink(source);
      } else {
        // Responsive image: preload both with media queries
        if (source.mobile) {
          createPreloadLink(source.mobile, '(max-width: 767px)');
        }
        createPreloadLink(source.desktop, source.mobile ? '(min-width: 768px)' : undefined);
      }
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
