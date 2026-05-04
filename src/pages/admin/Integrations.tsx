import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { Plug, Save } from "lucide-react";
import { IntegrationsTab } from "@/components/admin/settings/IntegrationsTab";

export default function Integrations() {
  const [gtmId, setGtmId] = useState("");
  const [fbPixel, setFbPixel] = useState("");
  const [saving, setSaving] = useState(false);

  const { data: store, refetch } = useQuery({
    queryKey: ["store-integrations"],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return null;
      const { data, error } = await supabase
        .from("stores")
        .select("id, google_tag_manager_id, facebook_pixel_id")
        .eq("user_id", user.id)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  useEffect(() => {
    if (store) {
      setGtmId(store.google_tag_manager_id || "");
      setFbPixel(store.facebook_pixel_id || "");
    }
  }, [store]);

  const handleSave = async () => {
    if (!store?.id) return;
    setSaving(true);
    try {
      const { error } = await supabase
        .from("stores")
        .update({
          google_tag_manager_id: gtmId.trim() || null,
          facebook_pixel_id: fbPixel.trim() || null,
        })
        .eq("id", store.id);
      if (error) throw error;
      toast.success("Integrações salvas");
      refetch();
    } catch (e: any) {
      toast.error(e.message || "Erro ao salvar");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="container max-w-4xl mx-auto py-6 px-4 space-y-6">
      <div className="flex items-center gap-3">
        <div className="p-2 rounded-lg bg-primary/10">
          <Plug className="w-5 h-5 text-primary" />
        </div>
        <div>
          <h1 className="text-2xl font-bold">Integrações</h1>
          <p className="text-sm text-muted-foreground">
            Google Tag Manager, Facebook Pixel e API Marketize
          </p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Pixels & Rastreamento</CardTitle>
          <CardDescription>
            Configure os IDs dos pixels para rastrear conversões e eventos da sua loja.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="gtm">Google Tag Manager ID</Label>
            <Input
              id="gtm"
              value={gtmId}
              onChange={(e) => setGtmId(e.target.value)}
              placeholder="GTM-XXXXXXX"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="fbp">Facebook Pixel ID</Label>
            <Input
              id="fbp"
              value={fbPixel}
              onChange={(e) => setFbPixel(e.target.value)}
              placeholder="000000000000000"
            />
          </div>
          <div className="flex justify-end">
            <Button onClick={handleSave} disabled={saving || !store?.id}>
              <Save className="w-4 h-4" /> {saving ? "Salvando..." : "Salvar"}
            </Button>
          </div>
        </CardContent>
      </Card>

      <IntegrationsTab />
    </div>
  );
}
