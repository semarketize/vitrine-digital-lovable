import { 
  Store, 
  MapPin, 
  Truck, 
  Palette, 
  BarChart3, 
  CheckCircle2, 
  AlertCircle,
  ChevronRight,
  Sparkles,
  Lock,
  CreditCard,
  Plug
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { hasExplicitPaymentConfig, parsePaymentMethods, getEnabledMethods } from "@/lib/paymentMethods";

interface SettingsStatus {
  basic: { complete: boolean; summary: string };
  location: { complete: boolean; summary: string };
  delivery: { complete: boolean; summary: string };
  payments: { complete: boolean; summary: string };
  appearance: { complete: boolean; summary: string };
  marketing: { complete: boolean; summary: string };
  integrations: { complete: boolean; summary: string };
}

interface SettingsSectionCardProps {
  id: string;
  title: string;
  description: string;
  icon: React.ElementType;
  status: { complete: boolean; summary: string };
  isHighlighted?: boolean;
  isLocked?: boolean;
  onClick: () => void;
}

const SettingsSectionCard = ({
  title,
  description,
  icon: Icon,
  status,
  isHighlighted,
  isLocked,
  onClick,
}: SettingsSectionCardProps) => {
  return (
    <Card 
      className={cn(
        "cursor-pointer transition-all duration-200 group overflow-hidden",
        isLocked 
          ? "opacity-70 border-dashed border-muted-foreground/30 hover:border-primary/50" 
          : "hover:shadow-md hover:border-primary/50",
        !isLocked && isHighlighted && "border-amber-400 bg-amber-50/50 dark:bg-amber-950/20",
        !isLocked && status.complete && "border-green-200 dark:border-green-900"
      )}
      onClick={onClick}
    >
      <CardContent className="p-3 sm:p-4">
        <div className="flex items-start gap-3">
          <div className={cn(
            "w-10 h-10 sm:w-12 sm:h-12 rounded-lg sm:rounded-xl flex items-center justify-center shrink-0 transition-colors relative",
            isLocked
              ? "bg-muted/50 text-muted-foreground"
              : status.complete 
                ? "bg-green-100 text-green-600 dark:bg-green-950 dark:text-green-400" 
                : isHighlighted 
                  ? "bg-amber-100 text-amber-600 dark:bg-amber-950 dark:text-amber-400"
                  : "bg-muted text-muted-foreground"
          )}>
            <Icon className="w-5 h-5 sm:w-6 sm:h-6" />
            {isLocked && (
              <div className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-primary flex items-center justify-center">
                <Lock className="w-2.5 h-2.5 text-primary-foreground" />
              </div>
            )}
          </div>
          
          <div className="flex-1 min-w-0 overflow-hidden">
            <div className="flex items-center gap-1.5 sm:gap-2 mb-1 flex-wrap">
              <h3 className="font-semibold text-xs sm:text-sm">{title}</h3>
              {isLocked ? (
                <Badge className="bg-primary/10 text-primary border-primary/20 text-[9px] sm:text-[10px] px-1 sm:px-1.5 py-0 whitespace-nowrap">
                  <Lock className="w-2.5 h-2.5 sm:w-3 sm:h-3 mr-0.5" />
                  PRO
                </Badge>
              ) : status.complete ? (
                <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200 text-[9px] sm:text-[10px] px-1 sm:px-1.5 py-0 whitespace-nowrap dark:bg-green-950/50 dark:text-green-400 dark:border-green-800">
                  <CheckCircle2 className="w-2.5 h-2.5 sm:w-3 sm:h-3 mr-0.5" />
                  Completo
                </Badge>
              ) : (
                <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200 text-[9px] sm:text-[10px] px-1 sm:px-1.5 py-0 whitespace-nowrap dark:bg-amber-950/50 dark:text-amber-400 dark:border-amber-800">
                  <AlertCircle className="w-2.5 h-2.5 sm:w-3 sm:h-3 mr-0.5" />
                  Pendente
                </Badge>
              )}
            </div>
            <p className="text-[10px] sm:text-xs text-muted-foreground mb-1 sm:mb-2 line-clamp-2">{description}</p>
            <p className={cn(
              "text-[10px] sm:text-xs font-medium truncate",
              isLocked && "text-muted-foreground"
            )}>
              {isLocked ? "Faça upgrade para acessar" : status.summary}
            </p>
          </div>
          
          <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5 text-muted-foreground group-hover:text-primary transition-colors shrink-0 mt-1" />
        </div>
      </CardContent>
    </Card>
  );
};

interface SettingsOverviewProps {
  store: any;
  zones: any[];
  cityFees: any[];
  banners: any[];
  onNavigate: (tab: string) => void;
  isLoading?: boolean;
  isBasicPlan?: boolean;
  onUpgrade?: () => void;
}

export const SettingsOverview = ({
  store,
  zones,
  cityFees,
  banners,
  onNavigate,
  isLoading = false,
  isBasicPlan = false,
  onUpgrade,
}: SettingsOverviewProps) => {
  // Show skeleton while loading to avoid showing incorrect "Pendente" status
  if (isLoading) {
    return (
      <div className="space-y-4 sm:space-y-6 w-full overflow-hidden">
        {/* Progress Header Skeleton */}
        <Card className="bg-gradient-to-r from-primary/5 via-primary/10 to-primary/5 overflow-hidden">
          <CardContent className="p-3 sm:p-4 md:p-6">
            <div className="flex flex-col gap-3 sm:gap-4">
              <div className="flex items-center gap-3">
                <Skeleton className="w-10 h-10 sm:w-12 sm:h-12 rounded-lg sm:rounded-xl" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-3 w-48" />
                </div>
              </div>
              <div className="w-full space-y-2">
                <div className="flex justify-between">
                  <Skeleton className="h-3 w-16" />
                  <Skeleton className="h-3 w-8" />
                </div>
                <Skeleton className="h-2 w-full" />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Section Cards Skeleton */}
        <div className="grid gap-3 sm:gap-4 grid-cols-1 md:grid-cols-2">
          {[1, 2, 3, 4, 5].map((i) => (
            <Card key={i} className="overflow-hidden">
              <CardContent className="p-3 sm:p-4">
                <div className="flex items-start gap-3">
                  <Skeleton className="w-10 h-10 sm:w-12 sm:h-12 rounded-lg sm:rounded-xl shrink-0" />
                  <div className="flex-1 space-y-2">
                    <div className="flex items-center gap-2">
                      <Skeleton className="h-4 w-24" />
                      <Skeleton className="h-4 w-16 rounded-full" />
                    </div>
                    <Skeleton className="h-3 w-full" />
                    <Skeleton className="h-3 w-3/4" />
                  </div>
                  <Skeleton className="w-4 h-4 sm:w-5 sm:h-5 shrink-0 mt-1" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }
  // Calculate status for each section
  const hasPayments = hasExplicitPaymentConfig(store?.payment_methods);
  const enabledPaymentMethods = hasPayments 
    ? getEnabledMethods(parsePaymentMethods(store?.payment_methods)) 
    : [];
    
  const status: SettingsStatus = {
    basic: {
      complete: !!(store?.name && store?.slug),
      summary: store?.name ? `${store.name} • /${store.slug}` : "Configure nome e URL da loja",
    },
    location: {
      complete: !!(store?.city && store?.zip_code && store?.whatsapp),
      summary: store?.city 
        ? `${store.city}/${store.state} • ${store.whatsapp || "WhatsApp não configurado"}` 
        : "Configure endereço e contato",
    },
    delivery: {
      complete: (zones?.length > 0 || cityFees?.length > 0) || store?.pickup_enabled,
      summary: zones?.length > 0 || cityFees?.length > 0
        ? `${zones?.length || 0} zona(s) • ${cityFees?.length || 0} cidade(s) • ${store?.pickup_enabled ? "Retirada ✓" : ""}`
        : store?.pickup_enabled 
          ? "Apenas retirada na loja"
          : "Configure opções de entrega",
    },
    payments: {
      complete: hasPayments,
      summary: hasPayments
        ? `${enabledPaymentMethods.length} método(s) configurado(s)`
        : "Configure as formas de pagamento aceitas",
    },
    appearance: {
      complete: !!(store?.logo_url || store?.primary_color),
      summary: store?.logo_url 
        ? `Logo configurado • ${banners?.length || 0} banner(s)` 
        : "Configure visual da loja",
    },
    marketing: {
      complete: !!(store?.google_tag_manager_id || store?.facebook_pixel_id),
      summary: store?.google_tag_manager_id || store?.facebook_pixel_id
        ? `${store.google_tag_manager_id ? "GTM ✓" : ""} ${store.facebook_pixel_id ? "Pixel ✓" : ""}`
        : "Opcional: configure tracking",
    },
    integrations: {
      complete: false,
      summary: "Conecte ao Marketize ou gere chaves de API",
    },
  };

  // Seções que requerem plano PRO (aparência agora disponível para básico)
  const proOnlySections = ['delivery', 'marketing'];

  // Para plano básico, considerar apenas seções disponíveis no cálculo de progresso
  const availableSections = isBasicPlan 
    ? Object.entries(status).filter(([key]) => !proOnlySections.includes(key))
    : Object.entries(status);
  
  // Calculate overall progress
  const completedSections = availableSections.filter(([, s]) => s.complete).length;
  const totalSections = availableSections.length;
  const progressPercentage = Math.round((completedSections / totalSections) * 100);

  // Find first incomplete section (excluding marketing which is optional, and locked sections)
  const prioritySections = isBasicPlan 
    ? ['basic', 'location', 'appearance'] as const
    : ['basic', 'location', 'delivery', 'appearance'] as const;
  const firstIncomplete = prioritySections.find(key => !status[key].complete);

  const sections = [
    { 
      id: "basic", 
      title: "Dados Básicos", 
      description: "Nome, CNPJ, descrição e URL da loja",
      icon: Store 
    },
    { 
      id: "location", 
      title: "Localização e Contato", 
      description: "Endereço, CEP, WhatsApp e segmento",
      icon: MapPin 
    },
    { 
      id: "delivery", 
      title: "Entrega", 
      description: "Zonas de frete, cidades e retirada",
      icon: Truck 
    },
    { 
      id: "payments", 
      title: "Formas de Pagamento", 
      description: "PIX, cartão, boleto e descontos",
      icon: CreditCard 
    },
    { 
      id: "appearance", 
      title: "Aparência", 
      description: "Logo, cores e banners promocionais",
      icon: Palette 
    },
    { 
      id: "marketing", 
      title: "Marketing", 
      description: "Google Tag Manager e Facebook Pixel",
      icon: BarChart3 
    },
    {
      id: "integrations",
      title: "Integrações",
      description: "Conecte ao Marketize e gerencie suas API keys",
      icon: Plug
    },
  ];

  return (
    <div className="space-y-4 sm:space-y-6 w-full overflow-hidden">
      {/* Progress Header */}
      <Card className="bg-gradient-to-r from-primary/5 via-primary/10 to-primary/5 overflow-hidden">
        <CardContent className="p-3 sm:p-4 md:p-6">
          <div className="flex flex-col gap-3 sm:gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-lg sm:rounded-xl bg-primary/20 flex items-center justify-center shrink-0">
                <Sparkles className="w-5 h-5 sm:w-6 sm:h-6 text-primary" />
              </div>
              <div className="flex-1 min-w-0">
                <h2 className="font-semibold text-sm sm:text-base">Configuração da Loja</h2>
                <p className="text-xs sm:text-sm text-muted-foreground">
                  {completedSections === totalSections 
                    ? "Todas as seções configuradas!" 
                    : `${completedSections} de ${totalSections} seções completas`}
                </p>
              </div>
            </div>
            
            <div className="w-full">
              <div className="flex items-center justify-between text-xs mb-1">
                <span className="text-muted-foreground">Progresso</span>
                <span className="font-medium">{progressPercentage}%</span>
              </div>
              <Progress value={progressPercentage} className="h-2" />
            </div>
          </div>

          {firstIncomplete && (
            <div className="mt-3 sm:mt-4 p-2 sm:p-3 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800">
              <div className="flex flex-col sm:flex-row sm:items-center gap-2 text-amber-700 dark:text-amber-400">
                <div className="flex items-center gap-2 flex-1 min-w-0">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span className="text-xs sm:text-sm font-medium truncate">
                    Próximo: {sections.find(s => s.id === firstIncomplete)?.title}
                  </span>
                </div>
                <Button 
                  size="sm" 
                  variant="outline" 
                  className="h-7 text-xs w-full sm:w-auto shrink-0"
                  onClick={() => onNavigate(firstIncomplete === 'location' ? 'contact' : firstIncomplete)}
                >
                  Configurar
                  <ChevronRight className="w-3 h-3 ml-1" />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Section Cards - Single column on mobile */}
      <div className="grid gap-3 sm:gap-4 grid-cols-1 md:grid-cols-2">
        {sections.map((section) => {
          const isLocked = isBasicPlan && proOnlySections.includes(section.id);
          
          return (
            <SettingsSectionCard
              key={section.id}
              id={section.id}
              title={section.title}
              description={section.description}
              icon={section.icon}
              status={status[section.id as keyof SettingsStatus]}
              isHighlighted={!isLocked && section.id === firstIncomplete}
              isLocked={isLocked}
              onClick={() => {
                if (isLocked && onUpgrade) {
                  onUpgrade();
                } else if (!isLocked) {
                  onNavigate(section.id === 'location' ? 'contact' : section.id);
                }
              }}
            />
          );
        })}
      </div>
    </div>
  );
};
