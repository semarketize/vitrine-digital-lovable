import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { Store, Package, Ticket, FolderOpen, ImageIcon } from "lucide-react";

interface UserStore {
  id: string;
  name: string;
}

interface User {
  id: string;
  name: string;
  email: string;
  stores: UserStore[];
}

interface AssignPlanDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user: User | null;
  onSuccess: () => void;
}

export function AssignPlanDialog({
  open,
  onOpenChange,
  user,
  onSuccess,
}: AssignPlanDialogProps) {
  const [selectedPlanId, setSelectedPlanId] = useState<string>("");
  const [reason, setReason] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [useCustomLimits, setUseCustomLimits] = useState(false);
  const [customLimits, setCustomLimits] = useState({
    max_products: "",
    max_images_per_product: "",
    max_categories: "",
    max_coupons: "",
    max_banners: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { data: plans } = useQuery({
    queryKey: ["subscription-plans-active"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("subscription_plans")
        .select("*")
        .eq("is_active", true)
        .order("display_order", { ascending: true });

      if (error) throw error;
      return data;
    },
  });

  const { data: currentSubscription } = useQuery({
    queryKey: ["user-subscription-admin", user?.id],
    enabled: !!user?.id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("user_subscriptions")
        .select("*, plan:subscription_plans(*)")
        .eq("user_id", user!.id)
        .single();

      if (error && error.code !== "PGRST116") throw error;
      return data;
    },
  });

  // Fetch resource counts across all user's stores
  const { data: resourceCounts } = useQuery({
    queryKey: ["user-resource-counts-admin", user?.id, user?.stores],
    enabled: !!user?.id && !!user?.stores && user.stores.length > 0,
    queryFn: async () => {
      const storeIds = user!.stores.map(s => s.id);

      const [productsRes, couponsRes, categoriesRes, bannersRes] = await Promise.all([
        supabase.from("products").select("id", { count: "exact", head: true }).in("store_id", storeIds),
        supabase.from("discount_coupons").select("id", { count: "exact", head: true }).in("store_id", storeIds),
        supabase.from("product_categories").select("id", { count: "exact", head: true }).in("store_id", storeIds),
        supabase.from("store_banners").select("id", { count: "exact", head: true }).in("store_id", storeIds),
      ]);

      return {
        products: productsRes.count || 0,
        coupons: couponsRes.count || 0,
        categories: categoriesRes.count || 0,
        banners: bannersRes.count || 0,
      };
    },
  });

  const parseCustomLimits = (limits: unknown): Record<string, number | null> | null => {
    if (!limits || typeof limits !== 'object') return null;
    return limits as Record<string, number | null>;
  };

  useEffect(() => {
    if (currentSubscription) {
      setSelectedPlanId(currentSubscription.plan_id);
      const parsedLimits = parseCustomLimits(currentSubscription.custom_limits);
      if (parsedLimits) {
        setUseCustomLimits(true);
        setCustomLimits({
          max_products: parsedLimits.max_products?.toString() || "",
          max_images_per_product: parsedLimits.max_images_per_product?.toString() || "",
          max_categories: parsedLimits.max_categories?.toString() || "",
          max_coupons: parsedLimits.max_coupons?.toString() || "",
          max_banners: parsedLimits.max_banners?.toString() || "",
        });
      }
    } else {
      setSelectedPlanId("");
      setUseCustomLimits(false);
      setCustomLimits({
        max_products: "",
        max_images_per_product: "",
        max_categories: "",
        max_coupons: "",
        max_banners: "",
      });
    }
    setReason("");
    setExpiresAt("");
  }, [currentSubscription, open]);

  const handleSubmit = async () => {
    if (!user || !selectedPlanId) return;

    setIsSubmitting(true);

    try {
      const { data: userData } = await supabase.auth.getUser();
      const adminUserId = userData.user?.id;

      // Prepare custom limits if enabled
      const customLimitsData = useCustomLimits
        ? {
            max_products: customLimits.max_products ? parseInt(customLimits.max_products) : null,
            max_images_per_product: customLimits.max_images_per_product ? parseInt(customLimits.max_images_per_product) : null,
            max_categories: customLimits.max_categories ? parseInt(customLimits.max_categories) : null,
            max_coupons: customLimits.max_coupons ? parseInt(customLimits.max_coupons) : null,
            max_banners: customLimits.max_banners ? parseInt(customLimits.max_banners) : null,
          }
        : null;

      if (currentSubscription) {
        // Update existing subscription
        const { error: updateError } = await supabase
          .from("user_subscriptions")
          .update({
            plan_id: selectedPlanId,
            expires_at: expiresAt || null,
            custom_limits: customLimitsData,
            assigned_by: adminUserId,
          })
          .eq("id", currentSubscription.id);

        if (updateError) throw updateError;

        // Log history if plan changed
        if (currentSubscription.plan_id !== selectedPlanId) {
          await supabase.from("subscription_history").insert({
            store_id: user.stores[0]?.id || user.id, // Legacy compatibility
            user_id: user.id,
            old_plan_id: currentSubscription.plan_id,
            new_plan_id: selectedPlanId,
            changed_by: adminUserId,
            reason: reason || null,
          });
        }

        toast.success("Plano atualizado com sucesso");
      } else {
        // Create new subscription
        const { error: insertError } = await supabase
          .from("user_subscriptions")
          .insert({
            user_id: user.id,
            plan_id: selectedPlanId,
            status: "active",
            expires_at: expiresAt || null,
            custom_limits: customLimitsData,
            assigned_by: adminUserId,
          });

        if (insertError) throw insertError;

        // Log history
        await supabase.from("subscription_history").insert({
          store_id: user.stores[0]?.id || user.id, // Legacy compatibility
          user_id: user.id,
          old_plan_id: null,
          new_plan_id: selectedPlanId,
          changed_by: adminUserId,
          reason: reason || "Atribuição inicial",
        });

        toast.success("Plano atribuído com sucesso");
      }

      onSuccess();
      onOpenChange(false);
    } catch (error: any) {
      toast.error(error.message || "Erro ao atribuir plano");
    } finally {
      setIsSubmitting(false);
    }
  };

  const selectedPlan = plans?.find((p) => p.id === selectedPlanId);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Gerenciar Plano do Usuário</DialogTitle>
          <DialogDescription>
            {user?.name} ({user?.email})
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* User's Stores */}
          {user?.stores && user.stores.length > 0 && (
            <div className="p-3 rounded-lg bg-muted/50">
              <p className="text-sm text-muted-foreground mb-2 flex items-center gap-2">
                <Store className="h-4 w-4" />
                Lojas do usuário ({user.stores.length})
              </p>
              <div className="flex flex-wrap gap-1">
                {user.stores.map((store) => (
                  <Badge key={store.id} variant="secondary" className="text-xs">
                    {store.name}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {/* Resource Usage */}
          {resourceCounts && (
            <div className="p-3 rounded-lg border">
              <p className="text-sm font-medium mb-2">Uso atual de recursos (todas as lojas)</p>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="flex items-center gap-1">
                  <Package className="h-3 w-3 text-blue-500" />
                  <span>Produtos: {resourceCounts.products}</span>
                </div>
                <div className="flex items-center gap-1">
                  <Ticket className="h-3 w-3 text-green-500" />
                  <span>Cupons: {resourceCounts.coupons}</span>
                </div>
                <div className="flex items-center gap-1">
                  <FolderOpen className="h-3 w-3 text-amber-500" />
                  <span>Categorias: {resourceCounts.categories}</span>
                </div>
                <div className="flex items-center gap-1">
                  <ImageIcon className="h-3 w-3 text-pink-500" />
                  <span>Banners: {resourceCounts.banners}</span>
                </div>
              </div>
            </div>
          )}

          {currentSubscription && (
            <div className="p-3 rounded-lg bg-muted">
              <p className="text-sm text-muted-foreground">Plano Atual</p>
              <div className="flex items-center gap-2 mt-1">
                <Badge>{currentSubscription.plan?.name}</Badge>
                <span className="text-sm">
                  Status: {currentSubscription.status}
                </span>
              </div>
            </div>
          )}

          <div className="space-y-2">
            <Label>Selecionar Plano</Label>
            <Select value={selectedPlanId} onValueChange={setSelectedPlanId}>
              <SelectTrigger>
                <SelectValue placeholder="Selecione um plano" />
              </SelectTrigger>
              <SelectContent>
                {plans?.map((plan) => (
                  <SelectItem key={plan.id} value={plan.id}>
                    {plan.name}
                    {plan.is_default && " (Padrão)"}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {selectedPlan && (
            <div className="p-3 rounded-lg border">
              <p className="text-sm font-medium">{selectedPlan.name}</p>
              <p className="text-sm text-muted-foreground">
                {selectedPlan.description}
              </p>
              <div className="grid grid-cols-2 gap-2 mt-2 text-xs">
                <span>Produtos: {selectedPlan.max_products ?? "Ilimitado"}</span>
                <span>Cupons: {selectedPlan.max_coupons ?? "Ilimitado"}</span>
              </div>
            </div>
          )}

          <div className="space-y-2">
            <Label>Data de Expiração (opcional)</Label>
            <Input
              type="datetime-local"
              value={expiresAt}
              onChange={(e) => setExpiresAt(e.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              Deixe vazio para sem expiração
            </p>
          </div>

          <Separator />

          <div className="flex items-center justify-between">
            <Label>Limites Customizados</Label>
            <Switch checked={useCustomLimits} onCheckedChange={setUseCustomLimits} />
          </div>

          {useCustomLimits && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">Máx. Produtos</Label>
                <Input
                  type="number"
                  min="0"
                  placeholder="Usar do plano"
                  value={customLimits.max_products}
                  onChange={(e) =>
                    setCustomLimits({ ...customLimits, max_products: e.target.value })
                  }
                />
              </div>
              <div>
                <Label className="text-xs">Máx. Imagens/Prod</Label>
                <Input
                  type="number"
                  min="1"
                  placeholder="Usar do plano"
                  value={customLimits.max_images_per_product}
                  onChange={(e) =>
                    setCustomLimits({ ...customLimits, max_images_per_product: e.target.value })
                  }
                />
              </div>
              <div>
                <Label className="text-xs">Máx. Cupons</Label>
                <Input
                  type="number"
                  min="0"
                  placeholder="Usar do plano"
                  value={customLimits.max_coupons}
                  onChange={(e) =>
                    setCustomLimits({ ...customLimits, max_coupons: e.target.value })
                  }
                />
              </div>
              <div>
                <Label className="text-xs">Máx. Categorias</Label>
                <Input
                  type="number"
                  min="0"
                  placeholder="Usar do plano"
                  value={customLimits.max_categories}
                  onChange={(e) =>
                    setCustomLimits({ ...customLimits, max_categories: e.target.value })
                  }
                />
              </div>
            </div>
          )}

          <div className="space-y-2">
            <Label>Motivo da alteração (opcional)</Label>
            <Textarea
              placeholder="Ex: Upgrade solicitado pelo cliente"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </div>

          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button onClick={handleSubmit} disabled={!selectedPlanId || isSubmitting}>
              {isSubmitting ? "Salvando..." : "Salvar"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}