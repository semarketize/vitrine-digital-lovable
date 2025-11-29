import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useCustomerOrders } from "@/hooks/useCustomerOrders";
import { useCustomerAuth } from "@/hooks/useCustomerAuth";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Package, ChevronDown, ChevronUp, Store } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";

const statusColors = {
  pending: "bg-yellow-500",
  converted: "bg-green-500",
  cancelled: "bg-red-500",
};

const statusLabels = {
  pending: "Em Processamento",
  converted: "Convertido",
  cancelled: "Cancelado",
};

export const OrdersTab = () => {
  const { userId } = useCustomerAuth();
  const { data: orders, isLoading } = useCustomerOrders(userId);
  const [openOrders, setOpenOrders] = useState<Record<string, boolean>>({});

  const toggleOrder = (orderId: string) => {
    setOpenOrders((prev) => ({ ...prev, [orderId]: !prev[orderId] }));
  };

  if (isLoading) {
    return (
      <Card className="p-6">
        <div className="text-center">Carregando pedidos...</div>
      </Card>
    );
  }

  if (!orders || orders.length === 0) {
    return (
      <Card className="p-8 text-center">
        <Package className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
        <h3 className="text-lg font-semibold mb-2">Nenhum pedido ainda</h3>
        <p className="text-sm text-muted-foreground mb-4">
          Você ainda não fez nenhuma compra
        </p>
        <Link to="/">
          <Button>Começar a Comprar</Button>
        </Link>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold mb-6">Minhas Compras</h2>

      {orders.map((order) => (
        <Collapsible
          key={order.id}
          open={openOrders[order.id]}
          onOpenChange={() => toggleOrder(order.id)}
        >
          <Card className="overflow-hidden">
            <CollapsibleTrigger asChild>
              <div className="p-4 cursor-pointer hover:bg-muted/50 transition-colors">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <Package className="w-4 h-4 text-muted-foreground" />
                      <span className="font-mono text-sm font-semibold">
                        {order.order_number}
                      </span>
                      <Badge
                        variant="secondary"
                        className={`${statusColors[order.status || "pending"]} text-white`}
                      >
                        {statusLabels[order.status || "pending"]}
                      </Badge>
                    </div>

                    <div className="flex items-center gap-2 text-sm text-muted-foreground mb-2">
                      <Store className="w-4 h-4" />
                      <span>{order.stores?.name}</span>
                      <span>•</span>
                      <span>
                        {format(new Date(order.created_at || ""), "dd/MM/yyyy", {
                          locale: ptBR,
                        })}
                      </span>
                    </div>

                    <div className="text-lg font-bold text-primary">
                      R$ {order.total_amount.toFixed(2).replace(".", ",")}
                    </div>
                  </div>

                  <Button variant="ghost" size="sm">
                    {openOrders[order.id] ? (
                      <ChevronUp className="w-4 h-4" />
                    ) : (
                      <ChevronDown className="w-4 h-4" />
                    )}
                  </Button>
                </div>
              </div>
            </CollapsibleTrigger>

            <CollapsibleContent>
              <div className="border-t p-4 bg-muted/30">
                <h4 className="font-semibold mb-3">Itens do Pedido</h4>
                <div className="space-y-2">
                  {order.order_items.map((item) => (
                    <div
                      key={item.id}
                      className="flex justify-between items-center text-sm"
                    >
                      <div className="flex-1">
                        <div className="font-medium">{item.product_name}</div>
                        {item.variant_name && (
                          <div className="text-xs text-muted-foreground">
                            {item.variant_name}
                          </div>
                        )}
                      </div>
                      <div className="text-right">
                        <div>
                          {item.quantity}x R${" "}
                          {item.unit_price.toFixed(2).replace(".", ",")}
                        </div>
                        <div className="font-semibold">
                          R$ {item.total_price.toFixed(2).replace(".", ",")}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {order.delivery_address && (
                  <div className="mt-4 pt-4 border-t">
                    <h4 className="font-semibold mb-2 text-sm">Endereço de Entrega</h4>
                    <p className="text-sm text-muted-foreground">
                      {order.delivery_address}
                    </p>
                  </div>
                )}

                <div className="mt-4 pt-4 border-t space-y-1 text-sm">
                  <div className="flex justify-between">
                    <span>Subtotal:</span>
                    <span>R$ {order.subtotal.toFixed(2).replace(".", ",")}</span>
                  </div>
                  {order.shipping_fee && order.shipping_fee > 0 && (
                    <div className="flex justify-between">
                      <span>Frete:</span>
                      <span>R$ {order.shipping_fee.toFixed(2).replace(".", ",")}</span>
                    </div>
                  )}
                  {order.discount_amount && order.discount_amount > 0 && (
                    <div className="flex justify-between text-green-600">
                      <span>Desconto:</span>
                      <span>- R$ {order.discount_amount.toFixed(2).replace(".", ",")}</span>
                    </div>
                  )}
                  <div className="flex justify-between font-bold text-base pt-2 border-t">
                    <span>Total:</span>
                    <span>R$ {order.total_amount.toFixed(2).replace(".", ",")}</span>
                  </div>
                </div>
              </div>
            </CollapsibleContent>
          </Card>
        </Collapsible>
      ))}
    </div>
  );
};
