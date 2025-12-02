import { MapPin, Star, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { formatZipCode } from "@/lib/shipping";
import type { CustomerAddress } from "@/hooks/useCustomerAddresses";

interface AddressCardProps {
  address: CustomerAddress;
  onEdit?: () => void;
  onDelete?: () => void;
  onSetDefault?: () => void;
  isDeleting?: boolean;
  showActions?: boolean;
  compact?: boolean;
}

export const AddressCard = ({
  address,
  onEdit,
  onDelete,
  onSetDefault,
  isDeleting,
  showActions = true,
  compact = false,
}: AddressCardProps) => {
  const fullAddress = [
    address.street,
    address.number && `nº ${address.number}`,
    address.complement,
  ]
    .filter(Boolean)
    .join(", ");

  if (compact) {
    return (
      <div className="flex items-start gap-3 p-3 rounded-lg border bg-background hover:bg-muted/50 transition-colors">
        <MapPin className="h-4 w-4 text-primary mt-0.5 shrink-0" />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-medium text-sm">{address.label}</span>
            {address.is_default && (
              <Badge variant="secondary" className="text-xs">
                <Star className="h-3 w-3 mr-1" />
                Padrão
              </Badge>
            )}
          </div>
          <p className="text-sm text-muted-foreground truncate">
            {fullAddress}
          </p>
          <p className="text-xs text-muted-foreground">
            {address.neighborhood} - {address.city}/{address.state} - {formatZipCode(address.zip_code)}
          </p>
        </div>
      </div>
    );
  }

  return (
    <Card className="p-4">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-3 flex-1 min-w-0">
          <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
            <MapPin className="h-5 w-5 text-primary" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-semibold">{address.label}</span>
              {address.is_default && (
                <Badge variant="secondary" className="text-xs">
                  <Star className="h-3 w-3 mr-1" />
                  Padrão
                </Badge>
              )}
            </div>
            <p className="text-sm text-foreground mt-1">{fullAddress}</p>
            <p className="text-sm text-muted-foreground">
              {address.neighborhood}
            </p>
            <p className="text-sm text-muted-foreground">
              {address.city}/{address.state} - CEP {formatZipCode(address.zip_code)}
            </p>
          </div>
        </div>

        {showActions && (
          <div className="flex items-center gap-1 shrink-0">
            {!address.is_default && onSetDefault && (
              <Button
                variant="ghost"
                size="sm"
                onClick={onSetDefault}
                className="text-muted-foreground hover:text-primary"
                title="Definir como padrão"
              >
                <Star className="h-4 w-4" />
              </Button>
            )}
            {onEdit && (
              <Button
                variant="ghost"
                size="sm"
                onClick={onEdit}
                className="text-muted-foreground hover:text-primary"
              >
                <Pencil className="h-4 w-4" />
              </Button>
            )}
            {onDelete && (
              <Button
                variant="ghost"
                size="sm"
                onClick={onDelete}
                disabled={isDeleting}
                className="text-muted-foreground hover:text-destructive"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            )}
          </div>
        )}
      </div>
    </Card>
  );
};
