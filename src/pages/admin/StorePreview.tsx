import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { ArrowLeft, ExternalLink, Monitor, Smartphone, Tablet } from "lucide-react";
import { useState } from "react";
import { StorePreviewContent } from "@/components/admin/StorePreviewContent";
import { Skeleton } from "@/components/ui/skeleton";
import { FeatureGate } from "@/components/admin/FeatureGate";

const StorePreview = () => {
  const navigate = useNavigate();
  const [deviceView, setDeviceView] = useState<"desktop" | "tablet" | "mobile">("desktop");

  const { data: user } = useQuery({
    queryKey: ["user"],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");
      return user;
    },
  });

  const { data: store, isLoading: isLoadingStore } = useQuery({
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

  const openInNewTab = () => {
    if (store?.slug) {
      window.open(`/store/${store.slug}`, "_blank");
    }
  };

  const getContainerStyles = () => {
    switch (deviceView) {
      case "mobile":
        return {
          width: "375px",
          height: "667px",
          borderRadius: "2rem",
        };
      case "tablet":
        return {
          width: "768px",
          height: "1024px",
          borderRadius: "1.5rem",
        };
      default:
        return {
          width: "100%",
          height: "100%",
          borderRadius: "0.5rem",
        };
    }
  };

  return (
    <FeatureGate 
      feature="own_store" 
      featureLabel="Preview da Vitrine"
      description="Visualize e teste sua vitrine digital antes de publicar. Disponível no Plano Profissional."
      benefits={[
        "Visualize sua loja em diferentes dispositivos",
        "Teste a experiência do cliente",
        "Copie o link para compartilhar"
      ]}
    >
      <div className="h-screen flex flex-col bg-muted/20">
        <header className="bg-background/95 backdrop-blur-lg border-b border-border/50 px-6 py-4 shrink-0 shadow-sm">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Button variant="ghost" size="icon" onClick={() => navigate("/admin")} className="hover:bg-muted/80 transition-colors">
                <ArrowLeft className="h-5 w-5" />
              </Button>
              <div>
                <h1 className="text-xl font-bold tracking-tight">Preview da Vitrine Digital</h1>
                <p className="text-sm text-muted-foreground">
                  {store?.name} - /{store?.slug}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1 bg-muted rounded-lg p-1">
                <Button
                  variant={deviceView === "desktop" ? "secondary" : "ghost"}
                  size="icon"
                  onClick={() => setDeviceView("desktop")}
                  className="transition-all duration-200"
                >
                  <Monitor className="h-4 w-4" />
                </Button>
                <Button
                  variant={deviceView === "tablet" ? "secondary" : "ghost"}
                  size="icon"
                  onClick={() => setDeviceView("tablet")}
                  className="transition-all duration-200"
                >
                  <Tablet className="h-4 w-4" />
                </Button>
                <Button
                  variant={deviceView === "mobile" ? "secondary" : "ghost"}
                  size="icon"
                  onClick={() => setDeviceView("mobile")}
                  className="transition-all duration-200"
                >
                  <Smartphone className="h-4 w-4" />
                </Button>
              </div>
              <Button variant="outline" onClick={openInNewTab} className="shadow-sm hover:shadow-md transition-all">
                <ExternalLink className="h-4 w-4 mr-2" />
                Abrir em nova aba
              </Button>
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-hidden flex items-center justify-center p-6">
          {isLoadingStore ? (
            <Skeleton className="w-full h-full max-w-4xl" />
          ) : store?.id ? (
            <div
              className="bg-background shadow-2xl overflow-hidden transition-all duration-300 flex flex-col"
              style={{
                ...getContainerStyles(),
                maxHeight: "100%",
                border: deviceView !== "desktop" ? "8px solid hsl(var(--border))" : undefined,
              }}
            >
              <div className="flex-1 overflow-auto">
                <StorePreviewContent storeId={store.id} store={store} />
              </div>
            </div>
          ) : (
            <div className="text-center text-muted-foreground">
              <p>Nenhuma loja encontrada</p>
            </div>
          )}
        </main>
      </div>
    </FeatureGate>
  );
};

export default StorePreview;
