import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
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
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { CouponDialog } from "@/components/admin/CouponDialog";
import { toast } from "sonner";
import { format } from "date-fns";

const Coupons = () => {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedCouponId, setSelectedCouponId] = useState<string | null>(null);

  const { data: store } = useQuery({
    queryKey: ["store"],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");
      
      const { data, error } = await supabase
        .from("stores")
        .select("*")
        .eq("user_id", user.id)
        .single();
      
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

  const handleDelete = async (couponId: string) => {
    if (!confirm("Deseja realmente excluir este cupom?")) return;

    const { error } = await supabase
      .from("discount_coupons")
      .delete()
      .eq("id", couponId);

    if (error) {
      toast.error("Erro ao excluir cupom");
      return;
    }

    toast.success("Cupom excluído com sucesso");
    refetch();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Cupons de Desconto</h1>
          <p className="text-muted-foreground">Crie e gerencie cupons promocionais</p>
        </div>
        <Button onClick={() => { setSelectedCouponId(null); setIsDialogOpen(true); }}>
          <Plus className="mr-2 h-4 w-4" />
          Novo Cupom
        </Button>
      </div>

      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Código</TableHead>
              <TableHead>Tipo</TableHead>
              <TableHead>Valor</TableHead>
              <TableHead>Validade</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {coupons?.map((coupon) => (
              <TableRow key={coupon.id}>
                <TableCell className="font-mono font-bold">{coupon.code}</TableCell>
                <TableCell>
                  <Badge variant="outline">
                    {coupon.discount_type === "fixed" ? "Valor Fixo" : "Porcentagem"}
                  </Badge>
                </TableCell>
                <TableCell>
                  {coupon.discount_type === "fixed"
                    ? `R$ ${coupon.discount_value.toFixed(2)}`
                    : `${coupon.discount_value}%`}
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
                  <Switch
                    checked={coupon.is_active}
                    onCheckedChange={() => handleToggleActive(coupon.id, coupon.is_active)}
                  />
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
                      onClick={() => handleDelete(coupon.id)}
                    >
                      Excluir
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>

      <CouponDialog
        open={isDialogOpen}
        onOpenChange={setIsDialogOpen}
        couponId={selectedCouponId}
        storeId={store?.id}
        onSuccess={refetch}
      />
    </div>
  );
};

export default Coupons;