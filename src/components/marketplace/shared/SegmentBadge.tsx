import { Badge } from "@/components/ui/badge";

const segmentColors: Record<string, string> = {
  "Restaurantes": "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400",
  "Mercados": "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
  "Moda": "bg-pink-100 text-pink-700 dark:bg-pink-900/30 dark:text-pink-400",
  "Beleza": "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400",
  "Serviços": "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
  "Tecnologia": "bg-cyan-100 text-cyan-700 dark:bg-cyan-900/30 dark:text-cyan-400",
  "Saúde": "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
  "Educação": "bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400",
  "Pet": "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
  "Casa e Jardim": "bg-lime-100 text-lime-700 dark:bg-lime-900/30 dark:text-lime-400",
  "Automotivo": "bg-slate-100 text-slate-700 dark:bg-slate-900/30 dark:text-slate-400",
  "Esportes": "bg-teal-100 text-teal-700 dark:bg-teal-900/30 dark:text-teal-400",
};

interface SegmentBadgeProps {
  segment: string;
  variant?: "default" | "overlay";
  className?: string;
}

export function SegmentBadge({ segment, variant = "default", className = "" }: SegmentBadgeProps) {
  const segmentColor = segmentColors[segment] || "bg-secondary text-secondary-foreground";
  
  if (variant === "overlay") {
    return (
      <Badge 
        variant="secondary" 
        className={`bg-white/20 backdrop-blur-sm text-white text-[10px] border-0 ${className}`}
      >
        {segment}
      </Badge>
    );
  }

  return (
    <Badge 
      variant="outline" 
      className={`text-[10px] sm:text-xs font-medium ${segmentColor} border-0 ${className}`}
    >
      {segment}
    </Badge>
  );
}
