import { useState } from "react";
import { 
  Store, 
  MapPin, 
  Truck, 
  Palette, 
  BarChart3, 
  CheckCircle2, 
  AlertCircle,
  ChevronRight,
  Sparkles
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

interface SettingsStatus {
  basic: { complete: boolean; summary: string };
  location: { complete: boolean; summary: string };
  delivery: { complete: boolean; summary: string };
  appearance: { complete: boolean; summary: string };
  marketing: { complete: boolean; summary: string };
}

interface SettingsSectionCardProps {
  id: string;
  title: string;
  description: string;
  icon: React.ElementType;
  status: { complete: boolean; summary: string };
  isHighlighted?: boolean;
  onClick: () => void;
}

const SettingsSectionCard = ({
  title,
  description,
  icon: Icon,
  status,
  isHighlighted,
  onClick,
}: SettingsSectionCardProps) => {
  return (
    <Card 
      className={cn(
        "cursor-pointer transition-all duration-200 hover:shadow-md hover:border-primary/50 group",
        isHighlighted && "border-amber-400 bg-amber-50/50 dark:bg-amber-950/20",
        status.complete && "border-green-200 dark:border-green-900"
      )}
      onClick={onClick}
    >
      <CardContent className="p-4">
        <div className="flex items-start gap-4">
          <div className={cn(
            "w-12 h-12 rounded-xl flex items-center justify-center shrink-0 transition-colors",
            status.complete 
              ? "bg-green-100 text-green-600 dark:bg-green-950 dark:text-green-400" 
              : isHighlighted 
                ? "bg-amber-100 text-amber-600 dark:bg-amber-950 dark:text-amber-400"
                : "bg-muted text-muted-foreground"
          )}>
            <Icon className="w-6 h-6" />
          </div>
          
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <h3 className="font-semibold text-sm">{title}</h3>
              {status.complete ? (
                <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200 text-[10px] px-1.5 py-0">
                  <CheckCircle2 className="w-3 h-3 mr-1" />
                  Completo
                </Badge>
              ) : (
                <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200 text-[10px] px-1.5 py-0">
                  <AlertCircle className="w-3 h-3 mr-1" />
                  Pendente
                </Badge>
              )}
            </div>
            <p className="text-xs text-muted-foreground mb-2">{description}</p>
            <p className="text-xs font-medium truncate">{status.summary}</p>
          </div>
          
          <ChevronRight className="w-5 h-5 text-muted-foreground group-hover:text-primary transition-colors shrink-0" />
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
}

export const SettingsOverview = ({
  store,
  zones,
  cityFees,
  banners,
  onNavigate,
}: SettingsOverviewProps) => {
  // Calculate status for each section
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
  };

  // Calculate overall progress
  const completedSections = Object.values(status).filter(s => s.complete).length;
  const totalSections = Object.keys(status).length;
  const progressPercentage = Math.round((completedSections / totalSections) * 100);

  // Find first incomplete section (excluding marketing which is optional)
  const prioritySections = ['basic', 'location', 'delivery', 'appearance'] as const;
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
  ];

  return (
    <div className="space-y-6">
      {/* Progress Header */}
      <Card className="bg-gradient-to-r from-primary/5 via-primary/10 to-primary/5">
        <CardContent className="p-4 md:p-6">
          <div className="flex flex-col md:flex-row md:items-center gap-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-primary/20 flex items-center justify-center">
                <Sparkles className="w-6 h-6 text-primary" />
              </div>
              <div>
                <h2 className="font-semibold">Configuração da Loja</h2>
                <p className="text-sm text-muted-foreground">
                  {completedSections === totalSections 
                    ? "Todas as seções estão configuradas!" 
                    : `${completedSections} de ${totalSections} seções completas`}
                </p>
              </div>
            </div>
            
            <div className="flex-1 md:max-w-xs ml-auto">
              <div className="flex items-center justify-between text-xs mb-1">
                <span className="text-muted-foreground">Progresso</span>
                <span className="font-medium">{progressPercentage}%</span>
              </div>
              <Progress value={progressPercentage} className="h-2" />
            </div>
          </div>

          {firstIncomplete && (
            <div className="mt-4 p-3 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800">
              <div className="flex items-center gap-2 text-amber-700 dark:text-amber-400">
                <AlertCircle className="w-4 h-4" />
                <span className="text-sm font-medium">
                  Próximo passo: Configure "{sections.find(s => s.id === firstIncomplete)?.title}"
                </span>
                <Button 
                  size="sm" 
                  variant="outline" 
                  className="ml-auto h-7 text-xs"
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

      {/* Section Cards Grid */}
      <div className="grid gap-4 md:grid-cols-2">
        {sections.map((section) => (
          <SettingsSectionCard
            key={section.id}
            id={section.id}
            title={section.title}
            description={section.description}
            icon={section.icon}
            status={status[section.id as keyof SettingsStatus]}
            isHighlighted={section.id === firstIncomplete}
            onClick={() => onNavigate(section.id === 'location' ? 'contact' : section.id)}
          />
        ))}
      </div>
    </div>
  );
};
