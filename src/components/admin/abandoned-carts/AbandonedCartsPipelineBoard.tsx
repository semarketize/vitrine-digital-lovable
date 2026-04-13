import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { AbandonedCartPipelineCard } from "./AbandonedCartPipelineCard";
import { formatCurrency } from "@/lib/utils";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface AbandonedCart {
  id: string;
  customer_name: string | null;
  customer_phone: string | null;
  customer_email: string | null;
  cart_items: unknown;
  cart_total: number;
  checkout_step: string | null;
  created_at: string | null;
  status?: string | null;
  notes?: string | null;
  contact_attempts?: number | null;
  last_contact_at?: string | null;
  lost_reason?: string | null;
  recovered_at?: string | null;
}

interface AbandonedCartsPipelineBoardProps {
  carts: AbandonedCart[];
  onViewDetails: (cart: AbandonedCart) => void;
  onWhatsApp: (cart: AbandonedCart) => void;
  onRefetch: () => void;
}

const columns = [
  { status: "abandoned", title: "Abandonados", variant: "warning" as const },
  { status: "contacted", title: "Contatados", variant: "info" as const },
  { status: "recovered", title: "Recuperados", variant: "success" as const },
  { status: "lost", title: "Perdidos", variant: "destructive" as const },
];

const variantStyles = {
  warning: "border-l-4 border-l-amber-500 bg-amber-500/5",
  info: "border-l-4 border-l-blue-500 bg-blue-500/5",
  success: "border-l-4 border-l-green-500 bg-green-500/5",
  destructive: "border-l-4 border-l-red-500 bg-red-500/5",
};

const headerStyles = {
  warning: "bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-400",
  info: "bg-blue-50 dark:bg-blue-950/30 text-blue-700 dark:text-blue-400",
  success: "bg-green-50 dark:bg-green-950/30 text-green-700 dark:text-green-400",
  destructive: "bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-400",
};

export const AbandonedCartsPipelineBoard = ({ carts, onViewDetails, onWhatsApp, onRefetch }: AbandonedCartsPipelineBoardProps) => {
  const [dragOverColumn, setDragOverColumn] = useState<string | null>(null);

  const getCartsForStatus = (status: string) => {
    if (status === "abandoned") {
      return carts.filter(c => (!c.status || c.status === "abandoned") && !c.recovered_at);
    }
    if (status === "recovered") {
      return carts.filter(c => c.status === "recovered" || c.recovered_at);
    }
    return carts.filter(c => c.status === status);
  };

  const handleDrop = async (e: React.DragEvent, newStatus: string) => {
    e.preventDefault();
    setDragOverColumn(null);
    const cartId = e.dataTransfer.getData("cartId");
    if (!cartId) return;

    const updateData: Record<string, any> = { status: newStatus };
    if (newStatus === "recovered") {
      updateData.recovered_at = new Date().toISOString();
    } else {
      updateData.recovered_at = null;
    }
    if (newStatus !== "lost") {
      updateData.lost_reason = null;
    }

    const { error } = await supabase
      .from("abandoned_carts")
      .update(updateData)
      .eq("id", cartId);

    if (error) {
      toast.error("Erro ao atualizar status");
      return;
    }

    toast.success("Status atualizado!");
    onRefetch();
  };

  return (
    <div className="grid gap-4 grid-cols-1 md:grid-cols-2 lg:grid-cols-4">
      {columns.map((col) => {
        const colCarts = getCartsForStatus(col.status);
        const totalValue = colCarts.reduce((sum, c) => sum + Number(c.cart_total), 0);

        return (
          <Card
            key={col.status}
            className={cn(
              "flex flex-col h-[500px] transition-all duration-200 shadow-sm hover:shadow-md",
              variantStyles[col.variant],
              dragOverColumn === col.status && "ring-2 ring-primary scale-[1.02]"
            )}
            onDragOver={(e) => {
              e.preventDefault();
              e.dataTransfer.dropEffect = "move";
              setDragOverColumn(col.status);
            }}
            onDragLeave={() => setDragOverColumn(null)}
            onDrop={(e) => handleDrop(e, col.status)}
          >
            <div className={cn("p-3 rounded-t-lg border-b", headerStyles[col.variant])}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <h3 className="font-semibold text-sm">{col.title}</h3>
                  <Badge variant="secondary" className="text-xs shadow-sm">
                    {colCarts.length}
                  </Badge>
                </div>
                <div className="text-xs font-bold">
                  {formatCurrency(totalValue)}
                </div>
              </div>
            </div>

            <ScrollArea className="flex-1 p-2">
              <div className="space-y-2">
                {colCarts.length === 0 ? (
                  <div className="text-center text-muted-foreground text-sm py-8">
                    Nenhum carrinho
                  </div>
                ) : (
                  colCarts.map((cart) => (
                    <AbandonedCartPipelineCard
                      key={cart.id}
                      cart={cart}
                      onViewDetails={onViewDetails}
                      onWhatsApp={onWhatsApp}
                    />
                  ))
                )}
              </div>
            </ScrollArea>
          </Card>
        );
      })}
    </div>
  );
};
