import { useState } from "react";
import { SEOHead } from "@/components/SEOHead";
import { Plus, Info, Ticket, Globe, Store, EyeOff } from "lucide-react";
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
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { CouponDialog } from "@/components/admin/CouponDialog";
import { CouponStatusBadge } from "@/components/admin/CouponStatusBadge";
import { toast } from "sonner";
import { format } from "date-fns";
import { formatCouponMessage } from "@/lib/coupons";

const Coupons = () => {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedCouponId, setSelectedCouponId] = useState<string | null>(null);

  const [deleteCouponId, setDeleteCouponId] = useState<string | null>(null);

  const { data: user } = useQuery({
    queryKey: ["user"],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");
      return user;
    },
  });

  const { data: store } = useQuery({
    queryKey: ["store", user?.id],
    enabled: !!user?.id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("stores")
        .select("*")
        .eq("user_id", user!.id)
        .maybeSingle();
      
      if (error) throw error;
      return data;
    },
  });

  const { data: coupons, refetch } = useQuery({
    queryKey: ["coupons", store?.id],
    enabled: !!store?.id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("discount_coupons")
        .select("*")
        .eq("store_id", store!.id)
        .order("created_at", { ascending: false });
      
      if (error) throw error;
      return data;
    },
  });

  const handleToggleActive = async (couponId: string, currentStatus: boolean) => {
    const { error } = await supabase
      .from("discount_coupons")
      .update({ is_active: !currentStatus })
      .eq("id", couponId);

    if (error) {
      toast.error("Erro ao atualizar cupom");
      return;
    }

    toast.success("Cupom atualizado com sucesso");
    refetch();
  };

  const handleDelete = async () => {
    if (!deleteCouponId) return;

    const { error } = await supabase
      .from("discount_coupons")
      .delete()
      .eq("id", deleteCouponId);

    if (error) {
      toast.error("Erro ao excluir cupom");
      return;
    }

    toast.success("Cupom excluído com sucesso");
    setDeleteCouponId(null);
    refetch();
  };

  return (
    <div className="space-y-6">
      <SEOHead
        title="Cupons - Admin"
        description="Crie e gerencie cupons promocionais"
        noindex={true}
      />
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
            <span className="text-gradient-primary">Cupons de Desconto</span>
          </h1>
          <p className="text-muted-foreground text-sm mt-1">Crie e gerencie cupons promocionais</p>
        </div>
        <Button onClick={() => { setSelectedCouponId(null); setIsDialogOpen(true); }} className="shadow-sm hover:shadow-md transition-all">
          <Plus className="mr-2 h-4 w-4" />
          Novo Cupom
        </Button>
      </div>

      <Card className="shadow-sm">
        <CardHeader className="pb-3 border-b">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-purple-500/10 text-purple-600">
              <Ticket className="w-5 h-5" />
            </div>
            <CardTitle className="text-base">Seus Cupons ({coupons?.length || 0})</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Código</TableHead>
              <TableHead>Descrição</TableHead>
              <TableHead>Uso</TableHead>
              <TableHead>Validade</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {coupons?.map((coupon) => {
              const message = formatCouponMessage(coupon);
              
              return (
                <TableRow key={coupon.id}>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold">{coupon.code}</span>
                      {coupon.description && (
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Info className="h-3 w-3 text-muted-foreground cursor-help" />
                            </TooltipTrigger>
                            <TooltipContent>
                              <p className="max-w-xs">{coupon.description}</p>
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      )}
                      {coupon.is_active && (coupon as any).show_on_store !== false && (
                        <Badge variant="outline" className="bg-green-50 border-green-200 text-green-700 text-xs">
                          <Store className="w-3 h-3 mr-1" />
                          Loja
                        </Badge>
                      )}
                      {coupon.is_active && coupon.show_on_marketplace && (
                        <Badge variant="outline" className="bg-blue-50 border-blue-200 text-blue-700 text-xs">
                          <Globe className="w-3 h-3 mr-1" />
                          Marketplace
                        </Badge>
                      )}
                      {coupon.is_active && !(coupon as any).show_on_store && !coupon.show_on_marketplace && (
                        <Badge variant="outline" className="bg-amber-50 border-amber-200 text-amber-700 text-xs">
                          <EyeOff className="w-3 h-3 mr-1" />
                          Privado
                        </Badge>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="text-sm space-y-1">
                      <div className="font-medium">{message}</div>
                      {coupon.min_purchase_amount > 0 && (
                        <Badge variant="secondary" className="text-xs">
                          Min: R$ {coupon.min_purchase_amount.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </Badge>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="text-sm space-y-1">
                      {coupon.usage_limit ? (
                        <>
                          <div className="font-medium">
                            {coupon.usage_count} / {coupon.usage_limit}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {coupon.usage_limit - coupon.usage_count} restantes
                          </div>
                        </>
                      ) : (
                        <>
                          <div className="font-medium">{coupon.usage_count}</div>
                          <div className="text-xs text-muted-foreground">Ilimitado</div>
                        </>
                      )}
                      {(coupon as any).usage_limit_per_customer && (
                        <Badge variant="outline" className="text-[10px]">
                          Máx. {(coupon as any).usage_limit_per_customer}x/cliente
                        </Badge>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    {coupon.valid_from || coupon.valid_until ? (
                      <div className="text-sm">
                        {coupon.valid_from && (
                          <div>De: {format(new Date(coupon.valid_from), "dd/MM/yyyy")}</div>
                        )}
                        {coupon.valid_until && (
                          <div>Até: {format(new Date(coupon.valid_until), "dd/MM/yyyy")}</div>
                        )}
                      </div>
                    ) : (
                      <Badge variant="secondary">Vitalício</Badge>
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="space-y-2">
                      <CouponStatusBadge coupon={coupon} />
                      <Switch
                        checked={coupon.is_active}
                        onCheckedChange={() => handleToggleActive(coupon.id, coupon.is_active)}
                      />
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => { setSelectedCouponId(coupon.id); setIsDialogOpen(true); }}
                      >
                        Editar
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setDeleteCouponId(coupon.id)}
                      >
                        Excluir
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
        </CardContent>
      </Card>

      <CouponDialog
        open={isDialogOpen}
        onOpenChange={setIsDialogOpen}
        couponId={selectedCouponId}
        storeId={store?.id}
        onSuccess={refetch}
      />

      <AlertDialog open={!!deleteCouponId} onOpenChange={(open) => !open && setDeleteCouponId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir cupom?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta ação não pode ser desfeita. O cupom será removido permanentemente.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete}>Excluir</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default Coupons;