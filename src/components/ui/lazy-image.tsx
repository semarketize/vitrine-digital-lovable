import { useState, useRef, useEffect, ImgHTMLAttributes, useMemo } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

interface LazyImageProps extends ImgHTMLAttributes<HTMLImageElement> {
  src: string;
  alt: string;
  fallback?: React.ReactNode;
  aspectRatio?: string;
  skeletonClassName?: string;
  priority?: boolean;
  enableBlurUp?: boolean;
}

/**
 * Gera URL de placeholder blur para imagens do Supabase Storage
 */
function generateBlurPlaceholder(src: string): string | null {
  try {
    const url = new URL(src);
    // Funciona com Supabase Storage URLs
    if (url.hostname.includes('supabase')) {
      url.searchParams.set('width', '20');
      url.searchParams.set('quality', '10');
      return url.toString();
    }
  } catch {
    // URL inválida, retorna null
  }
  return null;
}

export function LazyImage({
  src,
  alt,
  fallback,
  aspectRatio,
  className,
  skeletonClassName,
  priority = false,
  enableBlurUp = true,
  ...props
}: LazyImageProps) {
  const [isLoaded, setIsLoaded] = useState(false);
  const [isInView, setIsInView] = useState(priority);
  const [hasError, setHasError] = useState(false);
  const [blurLoaded, setBlurLoaded] = useState(false);
  const imgRef = useRef<HTMLDivElement>(null);

  // Gerar blur placeholder URL
  const blurSrc = useMemo(() => 
    enableBlurUp ? generateBlurPlaceholder(src) : null, 
    [src, enableBlurUp]
  );

  useEffect(() => {
    // Skip intersection observer for priority images
    if (priority || !imgRef.current) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsInView(true);
          observer.disconnect();
        }
      },
      {
        rootMargin: "400px", // Aumentado para preload mais agressivo
        threshold: 0.01,
      }
    );

    observer.observe(imgRef.current);

    return () => observer.disconnect();
  }, [priority]);

  const handleLoad = () => {
    setIsLoaded(true);
  };

  const handleError = () => {
    setHasError(true);
    setIsLoaded(true);
    // Log para debug em desenvolvimento
    if (import.meta.env.DEV) {
      console.warn(`[LazyImage] Falha ao carregar imagem: ${src}`);
    }
  };

  // Priority images: render immediately with high fetch priority
  if (priority) {
    return (
      <div
        className={cn("relative overflow-hidden", aspectRatio)}
        style={{ contain: 'layout' }}
      >
        {!isLoaded && !hasError && (
          <Skeleton
            className={cn(
              "absolute inset-0 w-full h-full",
              skeletonClassName
            )}
          />
        )}
          <img
          src={src}
          alt={alt}
          className={cn(
            "w-full h-full object-cover transition-opacity duration-300",
            isLoaded ? "opacity-100" : "opacity-0",
            className
          )}
          onLoad={handleLoad}
          onError={handleError}
          loading="eager"
          decoding="sync"
          {...{ fetchpriority: "high" }}
          {...props}
        />
        {hasError && fallback && (
          <div className="absolute inset-0 flex items-center justify-center">
            {fallback}
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      ref={imgRef}
      className={cn("relative overflow-hidden", aspectRatio)}
      style={{ contain: 'layout' }}
    >
      {/* Blur placeholder - shown while main image loads */}
      {blurSrc && !isLoaded && !hasError && (
        <img
          src={blurSrc}
          alt=""
          aria-hidden="true"
          className={cn(
            "absolute inset-0 w-full h-full object-cover transition-opacity duration-300",
            "blur-xl scale-110",
            blurLoaded ? "opacity-100" : "opacity-0"
          )}
          onLoad={() => setBlurLoaded(true)}
        />
      )}

      {/* Skeleton placeholder - shown if no blur or while blur loads */}
      {!isLoaded && !blurLoaded && (
        <Skeleton
          className={cn(
            "absolute inset-0 w-full h-full",
            skeletonClassName
          )}
        />
      )}

      {/* Main image */}
      {isInView && !hasError && (
        <img
          src={src}
          alt={alt}
          className={cn(
            "w-full h-full object-cover transition-opacity duration-300",
            isLoaded ? "opacity-100" : "opacity-0",
            className
          )}
          onLoad={handleLoad}
          onError={handleError}
          loading="lazy"
          decoding="async"
          {...props}
        />
      )}

      {/* Fallback content when error or no src */}
      {hasError && fallback && (
        <div className="absolute inset-0 flex items-center justify-center">
          {fallback}
        </div>
      )}
    </div>
  );
}
