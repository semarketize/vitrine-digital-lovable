import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Plus, Tag, Trash2, Copy, Check, Percent, DollarSign, Link2, Store, ExternalLink, Info
} from "lucide-react";
import { MarketplaceCoupon } from "@/hooks/useMarketplaceProfile";
import { MarketplaceCouponDialog } from "./MarketplaceCouponDialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";

interface MarketplaceCouponsManagerProps {
  profileId?: string;
  coupons?: MarketplaceCoupon[];
  deleteCoupon?: (id: string) => Promise<void>;
}

export function MarketplaceCouponsManager({ 
  profileId,
  coupons = [],
  deleteCoupon
}: MarketplaceCouponsManagerProps) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const navigate = useNavigate();

  const handleDelete = async () => {
    if (deleteId && deleteCoupon) {
      await deleteCoupon(deleteId);
      setDeleteId(null);
    }
  };

  const copyCode = (code: string, id: string) => {
    navigator.clipboard.writeText(code);
    setCopiedId(id);
    toast.success("Código copiado!");
    setTimeout(() => setCopiedId(null), 2000);
  };

  const formatDiscount = (coupon: MarketplaceCoupon) => {
    if (coupon.discount_type === 'percentage') {
      return `${coupon.discount_value}%`;
    }
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(coupon.discount_value);
  };

  const isExpired = (coupon: MarketplaceCoupon) => {
    if (!coupon.end_date) return false;
    return new Date(coupon.end_date) < new Date();
  };

  const isMaxUsed = (coupon: MarketplaceCoupon) => {
    if (!coupon.max_uses) return false;
    return coupon.used_count >= coupon.max_uses;
  };

  const goToStorefrontCoupons = () => {
    navigate('/admin/cupons');
  };

  // Count synced vs exclusive
  const syncedCount = coupons?.filter(c => c.is_synced || c.coupon_id).length || 0;
  const exclusiveCount = (coupons?.length || 0) - syncedCount;

  return (
    <TooltipProvider>
      <>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-lg flex items-center gap-2">
                <Tag className="w-5 h-5" />
                Meus Cupons
              </CardTitle>
              <CardDescription>
                Cupons de desconto para seus clientes
              </CardDescription>
              {/* Stats badges */}
              {coupons && coupons.length > 0 && (
                <div className="flex items-center gap-2 mt-2">
                  {syncedCount > 0 && (
                    <Badge variant="outline" className="bg-blue-50 border-blue-200 text-blue-700 dark:bg-blue-950/30 dark:border-blue-800 dark:text-blue-400">
                      <Link2 className="w-3 h-3 mr-1" />
                      {syncedCount} da vitrine
                    </Badge>
                  )}
                  {exclusiveCount > 0 && (
                    <Badge variant="outline">
                      {exclusiveCount} exclusivo{exclusiveCount > 1 ? 's' : ''}
                    </Badge>
                  )}
                </div>
              )}
            </div>
            <Button onClick={() => setDialogOpen(true)}>
              <Plus className="w-4 h-4 mr-2" />
              Criar Cupom
            </Button>
          </CardHeader>
          <CardContent>
            {!coupons || coupons.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <Tag className="w-12 h-12 mx-auto mb-4 opacity-50" />
                <p className="font-medium">Nenhum cupom cadastrado</p>
                <p className="text-sm mt-1">
                  Crie cupons de desconto para atrair clientes
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {coupons.map((coupon) => {
                  const expired = isExpired(coupon);
                  const maxUsed = isMaxUsed(coupon);
                  const inactive = !coupon.is_active || expired || maxUsed;
                  const isSynced = coupon.is_synced || !!coupon.coupon_id;

                  return (
                    <div
                      key={coupon.id}
                      className={`flex items-center justify-between p-4 border rounded-xl transition-colors ${
                        inactive ? 'opacity-60 bg-muted/30' : 'hover:bg-muted/50'
                      } ${isSynced ? 'border-blue-200 dark:border-blue-800 bg-blue-50/30 dark:bg-blue-950/10' : ''}`}
                    >
                      <div className="flex items-center gap-4">
                        {/* Discount Badge */}
                        <div className={`p-3 rounded-xl ${
                          coupon.discount_type === 'percentage' 
                            ? 'bg-purple-100 dark:bg-purple-950/30' 
                            : 'bg-emerald-100 dark:bg-emerald-950/30'
                        }`}>
                          {coupon.discount_type === 'percentage' ? (
                            <Percent className="w-5 h-5 text-purple-600 dark:text-purple-400" />
                          ) : (
                            <DollarSign className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                          )}
                        </div>

                        {/* Info */}
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-mono font-bold text-lg">{coupon.code}</span>
                            <Badge variant={inactive ? 'secondary' : 'default'}>
                              {formatDiscount(coupon)} OFF
                            </Badge>
                            
                            {/* Synced Badge with Tooltip */}
                            {isSynced && (
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Badge 
                                    variant="outline" 
                                    className="gap-1 bg-blue-50 border-blue-200 text-blue-700 dark:bg-blue-950/30 dark:border-blue-800 dark:text-blue-400 cursor-help"
                                  >
                                    <Store className="w-3 h-3" />
                                    Sincronizado da Vitrine
                                  </Badge>
                                </TooltipTrigger>
                                <TooltipContent className="max-w-xs">
                                  <p className="text-sm">
                                    Este cupom vem da sua vitrine. Para editá-lo, acesse a área de Cupons.
                                  </p>
                                </TooltipContent>
                              </Tooltip>
                            )}
                            
                            {expired && (
                              <Badge variant="destructive">Expirado</Badge>
                            )}
                            {maxUsed && (
                              <Badge variant="secondary">Limite atingido</Badge>
                            )}
                          </div>
                          {coupon.description && (
                            <p className="text-sm text-muted-foreground mt-1">
                              {coupon.description}
                            </p>
                          )}
                          <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
                            {coupon.min_order_value && (
                              <span>
                                Mín: {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(coupon.min_order_value)}
                              </span>
                            )}
                            {coupon.max_uses && (
                              <span>Usos: {coupon.used_count}/{coupon.max_uses}</span>
                            )}
                            {coupon.end_date && (
                              <span>
                                Até: {new Date(coupon.end_date).toLocaleDateString('pt-BR')}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Actions */}
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() => copyCode(coupon.code, coupon.id)}
                        >
                          {copiedId === coupon.id ? (
                            <Check className="w-4 h-4 text-emerald-500" />
                          ) : (
                            <Copy className="w-4 h-4" />
                          )}
                        </Button>
                        
                        {isSynced ? (
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button
                                variant="outline"
                                size="icon"
                                onClick={goToStorefrontCoupons}
                              >
                                <ExternalLink className="w-4 h-4" />
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>
                              Editar na Vitrine
                            </TooltipContent>
                          </Tooltip>
                        ) : (
                          <Button
                            variant="outline"
                            size="icon"
                            onClick={() => setDeleteId(coupon.id)}
                            className="text-destructive hover:text-destructive"
                            title="Excluir cupom"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Coupon Dialog */}
        <MarketplaceCouponDialog
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          profileId={profileId}
        />

        {/* Delete Confirmation */}
        <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Excluir Cupom?</AlertDialogTitle>
              <AlertDialogDescription>
                Esta ação não pode ser desfeita. O cupom será removido permanentemente.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancelar</AlertDialogCancel>
              <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground">
                Excluir
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </>
    </TooltipProvider>
  );
}