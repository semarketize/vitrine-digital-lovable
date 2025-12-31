import { Button } from "@/components/ui/button";
import { ShoppingCart, MessageCircle, CheckCircle, XCircle, Clock, List } from "lucide-react";

export type CartStatusFilter = "all" | "abandoned" | "contacted" | "recovered" | "lost" | "expired";

interface CartStatusFilterProps {
  value: CartStatusFilter;
  onChange: (value: CartStatusFilter) => void;
  counts: Record<CartStatusFilter, number>;
}

const filters: { value: CartStatusFilter; label: string; icon: typeof ShoppingCart }[] = [
  { value: "all", label: "Todos", icon: List },
  { value: "abandoned", label: "Abandonados", icon: ShoppingCart },
  { value: "contacted", label: "Contatados", icon: MessageCircle },
  { value: "recovered", label: "Recuperados", icon: CheckCircle },
  { value: "lost", label: "Perdidos", icon: XCircle },
  { value: "expired", label: "Expirados", icon: Clock },
];

export const CartStatusFilterButtons = ({ value, onChange, counts }: CartStatusFilterProps) => {
  return (
    <div className="flex flex-wrap gap-2">
      {filters.map((filter) => {
        const Icon = filter.icon;
        const count = counts[filter.value];
        
        return (
          <Button
            key={filter.value}
            variant={value === filter.value ? "default" : "outline"}
            size="sm"
            onClick={() => onChange(filter.value)}
            className="gap-1.5"
          >
            <Icon className="w-3.5 h-3.5" />
            {filter.label}
            {count > 0 && (
              <span className={`text-xs px-1.5 py-0.5 rounded-full ${
                value === filter.value 
                  ? "bg-primary-foreground/20" 
                  : "bg-muted"
              }`}>
                {count}
              </span>
            )}
          </Button>
        );
      })}
    </div>
  );
};
