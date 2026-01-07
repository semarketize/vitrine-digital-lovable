import { cn } from "@/lib/utils";

interface ResponsiveBannerImageProps {
  desktopSrc: string;
  mobileSrc?: string | null;
  alt: string;
  priority?: boolean;
  className?: string;
  onClick?: () => void;
}

export function ResponsiveBannerImage({ 
  desktopSrc, 
  mobileSrc, 
  alt,
  priority = false,
  className,
  onClick
}: ResponsiveBannerImageProps) {
  const imgProps = {
    alt,
    className: cn("w-full h-auto", className),
    loading: priority ? "eager" as const : "lazy" as const,
    decoding: priority ? "sync" as const : "async" as const,
    ...(priority ? { fetchPriority: "high" as const } : {}),
    onClick
  };

  // If we have a mobile image, use <picture> element for automatic switching
  if (mobileSrc) {
    return (
      <picture>
        <source 
          media="(max-width: 767px)" 
          srcSet={mobileSrc} 
        />
        <source 
          media="(min-width: 768px)" 
          srcSet={desktopSrc} 
        />
        <img
          src={desktopSrc}
          {...imgProps}
        />
      </picture>
    );
  }

  // Fallback: just use the desktop image
  return (
    <img
      src={desktopSrc}
      {...imgProps}
    />
  );
}
