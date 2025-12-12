import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

interface StarRatingProps {
  rating: number;
  maxRating?: number;
  size?: "sm" | "md" | "lg";
  interactive?: boolean;
  onRatingChange?: (rating: number) => void;
  showCount?: boolean;
  count?: number;
  className?: string;
}

const sizeClasses = {
  sm: "w-3 h-3",
  md: "w-4 h-4",
  lg: "w-5 h-5",
};

export const StarRating = ({
  rating,
  maxRating = 5,
  size = "md",
  interactive = false,
  onRatingChange,
  showCount = false,
  count = 0,
  className,
}: StarRatingProps) => {
  const handleClick = (index: number) => {
    if (interactive && onRatingChange) {
      onRatingChange(index + 1);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent, index: number) => {
    if (interactive && onRatingChange && (e.key === "Enter" || e.key === " ")) {
      e.preventDefault();
      onRatingChange(index + 1);
    }
  };

  return (
    <div className={cn("flex items-center gap-1", className)}>
      <div className="flex items-center">
        {Array.from({ length: maxRating }).map((_, index) => {
          const filled = index < Math.floor(rating);
          const partial = index === Math.floor(rating) && rating % 1 > 0;
          const fillPercentage = partial ? (rating % 1) * 100 : 0;

          return (
            <button
              key={index}
              type="button"
              onClick={() => handleClick(index)}
              onKeyDown={(e) => handleKeyDown(e, index)}
              disabled={!interactive}
              className={cn(
                "relative transition-transform",
                interactive && "cursor-pointer hover:scale-110 focus:outline-none focus:ring-2 focus:ring-primary/50 rounded",
                !interactive && "cursor-default"
              )}
              aria-label={interactive ? `Avaliar ${index + 1} estrelas` : undefined}
            >
              {/* Background star (empty) */}
              <Star
                className={cn(
                  sizeClasses[size],
                  "text-muted-foreground/30"
                )}
              />
              
              {/* Foreground star (filled) */}
              {(filled || partial) && (
                <div
                  className="absolute inset-0 overflow-hidden"
                  style={{ width: filled ? "100%" : `${fillPercentage}%` }}
                >
                  <Star
                    className={cn(
                      sizeClasses[size],
                      "text-amber-500 fill-amber-500"
                    )}
                  />
                </div>
              )}
            </button>
          );
        })}
      </div>

      {showCount && (
        <span className="text-sm text-muted-foreground ml-1">
          {rating > 0 && <span className="font-medium">{rating.toFixed(1)}</span>}
          {count > 0 && (
            <span className="ml-1">
              ({count} {count === 1 ? "avaliação" : "avaliações"})
            </span>
          )}
        </span>
      )}
    </div>
  );
};
