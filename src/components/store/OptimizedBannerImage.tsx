import { useState, useEffect, useRef, useCallback } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { getBlurPlaceholder } from "@/lib/imageOptimization";
import { cn } from "@/lib/utils";

interface OptimizedBannerImageProps {
  desktopSrc: string;
  mobileSrc?: string | null;
  alt: string;
  isFirst?: boolean;
  linkUrl?: string | null;
  className?: string;
}

export function OptimizedBannerImage({
  desktopSrc,
  mobileSrc,
  alt,
  isFirst = false,
  linkUrl,
  className,
}: OptimizedBannerImageProps) {
  const [isLoaded, setIsLoaded] = useState(false);
  const [isInView, setIsInView] = useState(isFirst); // First banner always in view
  const [showBlur, setShowBlur] = useState(!isFirst);
  const containerRef = useRef<HTMLDivElement>(null);

  // Generate blur placeholder for non-first banners
  const blurSrc = !isFirst ? getBlurPlaceholder(desktopSrc) : null;
  const mobileBlurSrc = !isFirst && mobileSrc ? getBlurPlaceholder(mobileSrc) : null;

  // Intersection Observer for lazy loading
  useEffect(() => {
    if (isFirst || isInView) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setIsInView(true);
            observer.disconnect();
          }
        });
      },
      {
        rootMargin: "200px", // Start loading 200px before entering viewport
        threshold: 0,
      }
    );

    if (containerRef.current) {
      observer.observe(containerRef.current);
    }

    return () => observer.disconnect();
  }, [isFirst, isInView]);

  const handleLoad = useCallback(() => {
    setIsLoaded(true);
    // Small delay to ensure smooth transition
    setTimeout(() => setShowBlur(false), 100);
  }, []);

  const imageContent = (
    <div
      ref={containerRef}
      className={cn(
        "w-full overflow-hidden rounded-lg relative",
        className
      )}
    >
      {/* Fixed aspect ratio container - prevents layout shift */}
      <div className="aspect-[1080/500] md:aspect-[16/9] relative bg-muted">
        {/* Skeleton - shows immediately */}
        {!isLoaded && (
          <Skeleton className="absolute inset-0 w-full h-full rounded-lg" />
        )}

        {/* Blur placeholder for non-first banners */}
        {showBlur && blurSrc && isInView && (
          <picture className="absolute inset-0">
            {mobileBlurSrc && (
              <source media="(max-width: 767px)" srcSet={mobileBlurSrc} />
            )}
            <source media="(min-width: 768px)" srcSet={blurSrc} />
            <img
              src={blurSrc}
              alt=""
              aria-hidden="true"
              className="absolute inset-0 w-full h-full object-cover rounded-lg blur-sm scale-105"
              loading="eager"
            />
          </picture>
        )}

        {/* Main image */}
        {isInView && (
          <picture>
            {mobileSrc && (
              <source media="(max-width: 767px)" srcSet={mobileSrc} />
            )}
            <source media="(min-width: 768px)" srcSet={desktopSrc} />
            <img
              src={desktopSrc}
              alt={alt}
              className={cn(
                "absolute inset-0 w-full h-full object-cover rounded-lg transition-opacity duration-300",
                isLoaded ? "opacity-100" : "opacity-0"
              )}
              loading={isFirst ? "eager" : "lazy"}
              decoding={isFirst ? "sync" : "async"}
              fetchPriority={isFirst ? "high" : "auto"}
              onLoad={handleLoad}
            />
          </picture>
        )}
      </div>
    </div>
  );

  if (linkUrl) {
    return (
      <a
        href={linkUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="block"
      >
        {imageContent}
      </a>
    );
  }

  return imageContent;
}
