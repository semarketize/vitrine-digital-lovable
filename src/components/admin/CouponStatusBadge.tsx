import { Badge } from "@/components/ui/badge";
import { CheckCircle, XCircle, Clock, Calendar } from "lucide-react";
import { getCouponStatus } from "@/lib/coupons";

interface CouponStatusBadgeProps {
  coupon: any;
}

export function CouponStatusBadge({ coupon }: CouponStatusBadgeProps) {
  const status = getCouponStatus(coupon);

  const statusConfig = {
    active: {
      icon: CheckCircle,
      label: 'Ativo',
      variant: 'default' as const,
    },
    expired: {
      icon: Clock,
      label: 'Expirado',
      variant: 'destructive' as const,
    },
    depleted: {
      icon: XCircle,
      label: 'Esgotado',
      variant: 'secondary' as const,
    },
    scheduled: {
      icon: Calendar,
      label: 'Agendado',
      variant: 'outline' as const,
    },
    inactive: {
      icon: XCircle,
      label: 'Inativo',
      variant: 'secondary' as const,
    },
  };

  const config = statusConfig[status];
  const Icon = config.icon;

  return (
    <Badge variant={config.variant}>
      <Icon className="mr-1 h-3 w-3" />
      {config.label}
    </Badge>
  );
}
