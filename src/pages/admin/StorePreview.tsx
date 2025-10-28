import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { ArrowLeft, ExternalLink, Monitor, Smartphone, Tablet } from "lucide-react";
import { useState } from "react";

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

  const openInNewTab = () => {
    if (store?.slug) {
      window.open(`/store/${store.slug}`, "_blank");
    }
  };

  const getIframeWidth = () => {
    switch (deviceView) {
      case "mobile":
        return "375px";
      case "tablet":
        return "768px";
      default:
        return "100%";
    }
  };

  return (
    <div className="h-screen flex flex-col bg-muted/20">
      <header className="bg-background border-b px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={() => navigate("/admin")}>
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div>
              <h1 className="text-xl font-bold">Preview da Vitrine Digital</h1>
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
              >
                <Monitor className="h-4 w-4" />
              </Button>
              <Button
                variant={deviceView === "tablet" ? "secondary" : "ghost"}
                size="icon"
                onClick={() => setDeviceView("tablet")}
              >
                <Tablet className="h-4 w-4" />
              </Button>
              <Button
                variant={deviceView === "mobile" ? "secondary" : "ghost"}
                size="icon"
                onClick={() => setDeviceView("mobile")}
              >
                <Smartphone className="h-4 w-4" />
              </Button>
            </div>
            <Button variant="outline" onClick={openInNewTab}>
              <ExternalLink className="h-4 w-4 mr-2" />
              Abrir em nova aba
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1 overflow-hidden flex items-center justify-center p-6">
        <div
          className="bg-background rounded-lg shadow-2xl overflow-hidden transition-all duration-300"
          style={{
            width: getIframeWidth(),
            height: deviceView === "mobile" ? "667px" : "100%",
            maxHeight: "100%",
          }}
        >
          {store?.slug && (
            <iframe
              src={`/store/${store.slug}`}
              className="w-full h-full"
              title="Store Preview"
            />
          )}
        </div>
      </main>
    </div>
  );
};

export default StorePreview;
