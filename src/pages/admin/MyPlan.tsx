import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useSubscription } from "@/hooks/useSubscription";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { 
  Crown, 
  Package, 
  Image, 
  FolderOpen, 
  Ticket, 
  ImageIcon,
  CheckCircle2,
  XCircle,
  Calendar,
  Infinity,
  AlertTriangle
} from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Skeleton } from "@/components/ui/skeleton";
import { SEOHead } from "@/components/SEOHead";

const featureLabels: Record<string, { label: string; description: string }> = {
  marketplace_profile: { label: "Perfil no Marketplace", description: "Sua loja aparece no marketplace da cidade" },
  marketplace_highlights: { label: "Destaques", description: "Adicione destaques visuais ao seu perfil" },
  store_reviews: { label: "Avaliações", description: "Receba avaliações dos clientes" },
  coupons: { label: "Cupons de Desconto", description: "Crie cupons promocionais" },
  own_store: { label: "Loja Própria", description: "Tenha uma URL exclusiva para sua loja" },
  orders_management: { label: "Gestão de Pedidos", description: "Receba e gerencie pedidos online" },
  reports: { label: "Relatórios", description: "Acesse relatórios e análises de vendas" },
  shipping_zones: { label: "Zonas de Entrega", description: "Configure taxas por região" },
  advanced_settings: { label: "Configurações Avançadas", description: "Personalizações extras" },
  email_notifications: { label: "Notificações por Email", description: "Emails automáticos de pedidos" },
  activity_logs: { label: "Logs de Atividade", description: "Histórico de ações na loja" },
  product_variants: { label: "Variantes de Produto", description: "Adicione tamanhos, cores, etc." },
};

interface ResourceUsageProps {
  icon: React.ReactNode;
  label: string;
  current: number;
  max: number | null;
  colorClass?: string;
}

function ResourceUsage({ icon, label, current, max, colorClass = "bg-primary" }: ResourceUsageProps) {
  const isUnlimited = max === null;
  const percentage = isUnlimited ? 0 : Math.min((current / max) * 100, 100);
  const isWarning = !isUnlimited && percentage >= 80;
  const isLimit = !isUnlimited && percentage >= 100;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm font-medium">
          {icon}
          {label}
        </div>
        <div className={`text-sm font-semibold ${isLimit ? "text-destructive" : isWarning ? "text-yellow-600" : ""}`}>
          {current} / {isUnlimited ? <Infinity className="inline h-4 w-4" /> : max}
        </div>
      </div>
      {!isUnlimited && (
        <Progress 
          value={percentage} 
          className={`h-2 ${isLimit ? "[&>div]:bg-destructive" : isWarning ? "[&>div]:bg-yellow-500" : ""}`}
        />
      )}
      {isUnlimited && (
        <div className="h-2 bg-muted rounded-full overflow-hidden">
          <div className="h-full bg-gradient-to-r from-primary/30 to-primary/60 w-full" />
        </div>
      )}
    </div>
  );
}

export default function MyPlan() {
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

  const {
    plan,
    subscription,
    resourceCounts,
    isLoading,
    maxImagesPerProduct,
    isActive,
    isTrial,
    isExpired,
  } = useSubscription(store?.id);

  if (isLoading || !store) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-48" />
        <div className="grid gap-6 md:grid-cols-2">
          <Skeleton className="h-64" />
          <Skeleton className="h-64" />
        </div>
      </div>
    );
  }

  const features = plan?.features || {};

  return (
    <>
      <SEOHead
        title="Meu Plano | Vitrine Digital"
        description="Visualize seu plano atual, limites e uso de recursos"
      />

      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Meu Plano</h1>
          <p className="text-muted-foreground">
            Visualize seu plano atual e uso de recursos
          </p>
        </div>

        {/* Current Plan Card */}
        <Card className="border-2 border-primary/20 bg-gradient-to-br from-primary/5 to-transparent">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-3 rounded-full bg-primary/10">
                  <Crown className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <CardTitle className="text-2xl">{plan?.name || "Sem plano"}</CardTitle>
                  <CardDescription>{plan?.description}</CardDescription>
                </div>
              </div>
              <div className="flex flex-col items-end gap-2">
                {isActive && (
                  <Badge className="bg-green-500 hover:bg-green-600">
                    <CheckCircle2 className="mr-1 h-3 w-3" />
                    Ativo
                  </Badge>
                )}
                {isTrial && (
                  <Badge variant="secondary">
                    <Calendar className="mr-1 h-3 w-3" />
                    Período de Teste
                  </Badge>
                )}
                {isExpired && (
                  <Badge variant="destructive">
                    <AlertTriangle className="mr-1 h-3 w-3" />
                    Expirado
                  </Badge>
                )}
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {subscription?.started_at && (
              <p className="text-sm text-muted-foreground">
                Ativo desde {format(new Date(subscription.started_at), "dd 'de' MMMM 'de' yyyy", { locale: ptBR })}
              </p>
            )}
            {subscription?.expires_at && (
              <p className="text-sm text-muted-foreground">
                Expira em {format(new Date(subscription.expires_at), "dd 'de' MMMM 'de' yyyy", { locale: ptBR })}
              </p>
            )}
          </CardContent>
        </Card>

        <div className="grid gap-6 md:grid-cols-2">
          {/* Resource Usage */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Package className="h-5 w-5" />
                Uso de Recursos
              </CardTitle>
              <CardDescription>
                Acompanhe o uso dos recursos do seu plano
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <ResourceUsage
                icon={<Package className="h-4 w-4 text-blue-500" />}
                label="Produtos"
                current={resourceCounts?.products || 0}
                max={plan?.limits.max_products ?? null}
              />

              <ResourceUsage
                icon={<Image className="h-4 w-4 text-purple-500" />}
                label="Imagens por Produto"
                current={0}
                max={maxImagesPerProduct}
              />

              <ResourceUsage
                icon={<FolderOpen className="h-4 w-4 text-amber-500" />}
                label="Categorias"
                current={resourceCounts?.categories || 0}
                max={plan?.limits.max_categories ?? null}
              />

              <ResourceUsage
                icon={<Ticket className="h-4 w-4 text-green-500" />}
                label="Cupons"
                current={resourceCounts?.coupons || 0}
                max={plan?.limits.max_coupons ?? null}
              />

              <ResourceUsage
                icon={<ImageIcon className="h-4 w-4 text-pink-500" />}
                label="Banners"
                current={resourceCounts?.banners || 0}
                max={plan?.limits.max_banners ?? null}
              />
            </CardContent>
          </Card>

          {/* Features */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5" />
                Funcionalidades
              </CardTitle>
              <CardDescription>
                Recursos disponíveis no seu plano
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {Object.entries(featureLabels).map(([key, { label, description }]) => {
                  const isEnabled = features[key] === true;
                  return (
                    <div
                      key={key}
                      className={`flex items-start gap-3 p-3 rounded-lg border ${
                        isEnabled 
                          ? "bg-green-50 border-green-200 dark:bg-green-950/20 dark:border-green-900" 
                          : "bg-muted/50 border-transparent opacity-60"
                      }`}
                    >
                      {isEnabled ? (
                        <CheckCircle2 className="h-5 w-5 text-green-600 mt-0.5 flex-shrink-0" />
                      ) : (
                        <XCircle className="h-5 w-5 text-muted-foreground mt-0.5 flex-shrink-0" />
                      )}
                      <div>
                        <p className={`font-medium text-sm ${!isEnabled && "text-muted-foreground"}`}>
                          {label}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {description}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Upgrade CTA */}
        <Card className="bg-gradient-to-r from-primary/10 via-primary/5 to-transparent border-primary/20">
          <CardContent className="py-6">
            <div className="flex flex-col md:flex-row items-center justify-between gap-4">
              <div>
                <h3 className="text-lg font-semibold">Precisa de mais recursos?</h3>
                <p className="text-sm text-muted-foreground">
                  Entre em contato conosco para conhecer nossos planos avançados
                </p>
              </div>
              <a
                href="https://wa.me/5511999999999?text=Olá! Gostaria de saber mais sobre os planos da Vitrine Digital."
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center rounded-md bg-primary px-6 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
              >
                Falar com Suporte
              </a>
            </div>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
