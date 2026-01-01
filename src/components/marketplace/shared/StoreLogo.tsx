import { useState } from "react";
import { Store } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

interface StoreLogoProps {
  logoUrl: string | null;
  storeName: string;
  size?: "sm" | "md" | "lg";
  variant?: "circle" | "square";
  className?: string;
  isHovered?: boolean;
}

const sizeClasses = {
  sm: "w-12 h-12",
  md: "w-16 h-16 sm:w-20 sm:h-20",
  lg: "w-20 h-20 sm:w-24 sm:h-24",
};

const iconSizes = {
  sm: "h-5 w-5",
  md: "h-6 w-6 sm:h-8 sm:w-8",
  lg: "h-8 w-8",
};

export function StoreLogo({
  logoUrl,
  storeName,
  size = "md",
  variant = "circle",
  className = "",
  isHovered = false,
}: StoreLogoProps) {
  const [isLoaded, setIsLoaded] = useState(false);
  const [hasError, setHasError] = useState(false);
  
  const sizeClass = sizeClasses[size];
  const iconSize = iconSizes[size];
  const roundedClass = variant === "circle" ? "rounded-full" : "rounded-xl";
  
  return (
    <div 
      className={`
        ${sizeClass} 
        ${roundedClass} 
        overflow-hidden 
        border-2 border-border/50 
        shadow-sm 
        bg-muted
        transition-all duration-200
        ${isHovered ? "border-primary shadow-md" : ""}
        ${className}
      `}
    >
      {logoUrl && !hasError ? (
        <>
          {!isLoaded && (
            <Skeleton className="w-full h-full" />
          )}
          <img
            src={logoUrl}
            alt={storeName}
            className={`w-full h-full object-cover transition-opacity duration-300 ${isLoaded ? "opacity-100" : "opacity-0"}`}
            loading="lazy"
            decoding="async"
            onLoad={() => setIsLoaded(true)}
            onError={() => setHasError(true)}
          />
        </>
      ) : (
        <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-muted to-muted/80">
          <Store className={`${iconSize} text-muted-foreground/40`} />
        </div>
      )}
    </div>
  );
}
