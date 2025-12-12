import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { PipelineCard } from "./PipelineCard";
import { formatCurrency } from "@/lib/utils";
import { cn } from "@/lib/utils";

interface Order {
  id: string;
  order_number: string;
  customer_name: string;
  customer_phone: string;
  total_amount: number;
  created_at: string;
  status: string;
}

interface PipelineColumnProps {
  title: string;
  status: string;
  orders: Order[];
  variant: "warning" | "success" | "destructive";
  onViewDetails: (orderId: string) => void;
  onStatusChange: (orderId: string, newStatus: string) => void;
}

export const PipelineColumn = ({
  title,
  status,
  orders,
  variant,
  onViewDetails,
  onStatusChange,
}: PipelineColumnProps) => {
  const [isDragOver, setIsDragOver] = useState(false);
  
  const totalValue = orders.reduce((sum, o) => sum + Number(o.total_amount), 0);

  const variantStyles = {
    warning: "border-amber-500/30 bg-amber-500/5",
    success: "border-green-500/30 bg-green-500/5",
    destructive: "border-red-500/30 bg-red-500/5",
  };

  const headerStyles = {
    warning: "bg-amber-500/10 text-amber-700 dark:text-amber-400",
    success: "bg-green-500/10 text-green-700 dark:text-green-400",
    destructive: "bg-red-500/10 text-red-700 dark:text-red-400",
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    setIsDragOver(true);
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    const orderId = e.dataTransfer.getData("orderId");
    if (orderId) {
      onStatusChange(orderId, status);
    }
  };

  return (
    <Card
      className={cn(
        "flex flex-col h-[500px] transition-all",
        variantStyles[variant],
        isDragOver && "ring-2 ring-primary scale-[1.02]"
      )}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {/* Header */}
      <div className={cn("p-3 rounded-t-lg", headerStyles[variant])}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h3 className="font-semibold text-sm">{title}</h3>
            <Badge variant="secondary" className="text-xs">
              {orders.length}
            </Badge>
          </div>
          <div className="text-xs font-medium">
            {formatCurrency(totalValue)}
          </div>
        </div>
      </div>

      {/* Orders list */}
      <ScrollArea className="flex-1 p-2">
        <div className="space-y-2">
          {orders.length === 0 ? (
            <div className="text-center text-muted-foreground text-sm py-8">
              Nenhum pedido
            </div>
          ) : (
            orders.map((order) => (
              <PipelineCard
                key={order.id}
                order={order}
                onViewDetails={onViewDetails}
              />
            ))
          )}
        </div>
      </ScrollArea>
    </Card>
  );
};
