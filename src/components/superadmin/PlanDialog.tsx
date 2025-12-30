import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";

const featuresList = [
  { key: "marketplace_profile", label: "Perfil no Marketplace" },
  { key: "marketplace_highlights", label: "Destaques no Marketplace" },
  { key: "store_reviews", label: "Avaliações da Loja" },
  { key: "coupons", label: "Cupons de Desconto" },
  { key: "own_store", label: "Loja Própria (URL)" },
  { key: "orders_management", label: "Gestão de Pedidos" },
  { key: "reports", label: "Relatórios" },
  { key: "shipping_zones", label: "Zonas de Entrega" },
  { key: "advanced_settings", label: "Configurações Avançadas" },
  { key: "email_notifications", label: "Notificações por Email" },
  { key: "activity_logs", label: "Logs de Atividade" },
  { key: "product_variants", label: "Variantes de Produto" },
];

const planSchema = z.object({
  name: z.string().min(1, "Nome é obrigatório"),
  slug: z.string().min(1, "Slug é obrigatório").regex(/^[a-z0-9-]+$/, "Slug deve conter apenas letras minúsculas, números e hífens"),
  description: z.string().optional(),
  display_order: z.coerce.number().int().min(0),
  max_products: z.coerce.number().int().min(0).nullable(),
  max_images_per_product: z.coerce.number().int().min(1).nullable(),
  max_categories: z.coerce.number().int().min(0).nullable(),
  max_coupons: z.coerce.number().int().min(0).nullable(),
  max_banners: z.coerce.number().int().min(0).nullable(),
  price_monthly: z.coerce.number().min(0),
  price_yearly: z.coerce.number().min(0),
  features: z.record(z.boolean()),
});

type PlanFormData = z.infer<typeof planSchema>;

interface Plan {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  display_order: number;
  max_products: number | null;
  max_images_per_product: number | null;
  max_categories: number | null;
  max_coupons: number | null;
  max_banners: number | null;
  price_monthly: number;
  price_yearly: number;
  features: Record<string, boolean>;
}

interface PlanDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  plan: Plan | null;
  onSuccess: () => void;
}

export function PlanDialog({ open, onOpenChange, plan, onSuccess }: PlanDialogProps) {
  const isEditing = !!plan;

  const form = useForm<PlanFormData>({
    resolver: zodResolver(planSchema),
    defaultValues: {
      name: "",
      slug: "",
      description: "",
      display_order: 0,
      max_products: null,
      max_images_per_product: 5,
      max_categories: null,
      max_coupons: null,
      max_banners: null,
      price_monthly: 0,
      price_yearly: 0,
      features: featuresList.reduce((acc, f) => ({ ...acc, [f.key]: false }), {}),
    },
  });

  useEffect(() => {
    if (plan) {
      form.reset({
        name: plan.name,
        slug: plan.slug,
        description: plan.description || "",
        display_order: plan.display_order,
        max_products: plan.max_products,
        max_images_per_product: plan.max_images_per_product,
        max_categories: plan.max_categories,
        max_coupons: plan.max_coupons,
        max_banners: plan.max_banners,
        price_monthly: plan.price_monthly,
        price_yearly: plan.price_yearly,
        features: plan.features || {},
      });
    } else {
      form.reset({
        name: "",
        slug: "",
        description: "",
        display_order: 0,
        max_products: null,
        max_images_per_product: 5,
        max_categories: null,
        max_coupons: null,
        max_banners: null,
        price_monthly: 0,
        price_yearly: 0,
        features: featuresList.reduce((acc, f) => ({ ...acc, [f.key]: false }), {}),
      });
    }
  }, [plan, form]);

  const onSubmit = async (data: PlanFormData) => {
    try {
      const payload = {
        name: data.name,
        slug: data.slug,
        description: data.description || null,
        display_order: data.display_order,
        max_products: data.max_products,
        max_images_per_product: data.max_images_per_product,
        max_categories: data.max_categories,
        max_coupons: data.max_coupons,
        max_banners: data.max_banners,
        price_monthly: data.price_monthly,
        price_yearly: data.price_yearly,
        features: data.features,
      };

      if (isEditing) {
        const { error } = await supabase
          .from("subscription_plans")
          .update(payload)
          .eq("id", plan.id);

        if (error) throw error;
        toast.success("Plano atualizado com sucesso");
      } else {
        const { error } = await supabase
          .from("subscription_plans")
          .insert(payload);

        if (error) throw error;
        toast.success("Plano criado com sucesso");
      }

      onSuccess();
      onOpenChange(false);
    } catch (error: any) {
      toast.error(error.message || "Erro ao salvar plano");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? `Editar Plano: ${plan.name}` : "Novo Plano"}
          </DialogTitle>
          <DialogDescription className="sr-only">
            Formulário para criar ou editar plano de assinatura
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            {/* Basic Info */}
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Nome</FormLabel>
                    <FormControl>
                      <Input placeholder="Ex: Profissional" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="slug"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Slug</FormLabel>
                    <FormControl>
                      <Input placeholder="ex: profissional" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Descrição</FormLabel>
                  <FormControl>
                    <Textarea placeholder="Descrição do plano..." {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="display_order"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Ordem de Exibição</FormLabel>
                  <FormControl>
                    <Input type="number" min="0" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <Separator />

            {/* Limits */}
            <div>
              <h3 className="text-lg font-medium mb-4">Limites de Recursos</h3>
              <p className="text-sm text-muted-foreground mb-4">
                Deixe vazio para ilimitado
              </p>

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="max_products"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Máximo de Produtos</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          min="0"
                          placeholder="Ilimitado"
                          {...field}
                          value={field.value ?? ""}
                          onChange={(e) =>
                            field.onChange(e.target.value === "" ? null : parseInt(e.target.value))
                          }
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="max_images_per_product"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Máximo de Imagens/Produto</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          min="1"
                          placeholder="Ilimitado"
                          {...field}
                          value={field.value ?? ""}
                          onChange={(e) =>
                            field.onChange(e.target.value === "" ? null : parseInt(e.target.value))
                          }
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="max_categories"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Máximo de Categorias</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          min="0"
                          placeholder="Ilimitado"
                          {...field}
                          value={field.value ?? ""}
                          onChange={(e) =>
                            field.onChange(e.target.value === "" ? null : parseInt(e.target.value))
                          }
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="max_coupons"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Máximo de Cupons</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          min="0"
                          placeholder="Ilimitado"
                          {...field}
                          value={field.value ?? ""}
                          onChange={(e) =>
                            field.onChange(e.target.value === "" ? null : parseInt(e.target.value))
                          }
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="max_banners"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Máximo de Banners</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          min="0"
                          placeholder="Ilimitado"
                          {...field}
                          value={field.value ?? ""}
                          onChange={(e) =>
                            field.onChange(e.target.value === "" ? null : parseInt(e.target.value))
                          }
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </div>

            <Separator />

            {/* Features */}
            <div>
              <h3 className="text-lg font-medium mb-4">Funcionalidades</h3>

              <div className="grid grid-cols-2 gap-4">
                {featuresList.map((feature) => (
                  <FormField
                    key={feature.key}
                    control={form.control}
                    name={`features.${feature.key}`}
                    render={({ field }) => (
                      <FormItem className="flex items-center justify-between rounded-lg border p-3">
                        <FormLabel className="cursor-pointer flex-1">
                          {feature.label}
                        </FormLabel>
                        <FormControl>
                          <Switch
                            checked={field.value}
                            onCheckedChange={field.onChange}
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                ))}
              </div>
            </div>

            <Separator />

            {/* Pricing (future) */}
            <div>
              <h3 className="text-lg font-medium mb-4">Preços (Futuro)</h3>
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="price_monthly"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Preço Mensal (R$)</FormLabel>
                      <FormControl>
                        <Input type="number" min="0" step="0.01" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="price_yearly"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Preço Anual (R$)</FormLabel>
                      <FormControl>
                        <Input type="number" min="0" step="0.01" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
              >
                Cancelar
              </Button>
              <Button type="submit">
                {isEditing ? "Salvar" : "Criar Plano"}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
