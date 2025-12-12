import { PipelineColumn } from "./PipelineColumn";

interface Order {
  id: string;
  order_number: string;
  customer_name: string;
  customer_phone: string;
  total_amount: number;
  created_at: string;
  status: string;
}

interface SalesPipelineBoardProps {
  orders: Order[];
  onViewDetails: (orderId: string) => void;
  onStatusChange: (orderId: string, newStatus: string) => void;
}

export const SalesPipelineBoard = ({
  orders,
  onViewDetails,
  onStatusChange,
}: SalesPipelineBoardProps) => {
  const pendingOrders = orders.filter((o) => o.status === "pending");
  const convertedOrders = orders.filter((o) => o.status === "converted");
  const cancelledOrders = orders.filter((o) => o.status === "cancelled");

  return (
    <div className="grid gap-4 grid-cols-1 md:grid-cols-3">
      <PipelineColumn
        title="Pendentes"
        status="pending"
        orders={pendingOrders}
        variant="warning"
        onViewDetails={onViewDetails}
        onStatusChange={onStatusChange}
      />
      <PipelineColumn
        title="Convertidos"
        status="converted"
        orders={convertedOrders}
        variant="success"
        onViewDetails={onViewDetails}
        onStatusChange={onStatusChange}
      />
      <PipelineColumn
        title="Cancelados"
        status="cancelled"
        orders={cancelledOrders}
        variant="destructive"
        onViewDetails={onViewDetails}
        onStatusChange={onStatusChange}
      />
    </div>
  );
};
