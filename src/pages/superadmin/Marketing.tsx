import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Image as ImageIcon, Plus, Trash2, Edit, Bell } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";

export default function SuperAdminMarketing() {
  const queryClient = useQueryClient();
  const [selectedBanner, setSelectedBanner] = useState<any>(null);
  const [selectedPopup, setSelectedPopup] = useState<any>(null);
  const [bannerFile, setBannerFile] = useState<File | null>(null);
  const [popupFile, setPopupFile] = useState<File | null>(null);

  // Fetch banners
  const { data: banners } = useQuery({
    queryKey: ["marketing-banners"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("marketing_banners")
        .select("*")
        .order("display_order", { ascending: true });
      if (error) throw error;
      return data;
    },
  });

  // Fetch popups
  const { data: popups } = useQuery({
    queryKey: ["marketing-popups"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("marketing_popups")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  // Fetch notifications
  const { data: notifications } = useQuery({
    queryKey: ["marketing-notifications"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("marketing_notifications")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  // Upload image mutation
  const uploadImage = async (file: File, bucket: string) => {
    const fileExt = file.name.split(".").pop();
    const fileName = `${Date.now()}-${Math.random()}.${fileExt}`;
    const filePath = `${fileName}`;

    const { error: uploadError } = await supabase.storage
      .from(bucket)
      .upload(filePath, file);

    if (uploadError) throw uploadError;

    const { data: { publicUrl } } = supabase.storage
      .from(bucket)
      .getPublicUrl(filePath);

    return publicUrl;
  };

  // Create/Update banner mutation
  const saveBannerMutation = useMutation({
    mutationFn: async (data: any) => {
      let imageUrl = data.image_url;

      if (bannerFile) {
        imageUrl = await uploadImage(bannerFile, "marketing-assets");
      }

      if (data.id) {
        const { error } = await supabase
          .from("marketing_banners")
          .update({ ...data, image_url: imageUrl })
          .eq("id", data.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("marketing_banners")
          .insert({ ...data, image_url: imageUrl });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["marketing-banners"] });
      toast.success("Banner salvo com sucesso!");
      setSelectedBanner(null);
      setBannerFile(null);
    },
    onError: (error) => {
      toast.error("Erro ao salvar banner");
      console.error(error);
    },
  });

  // Delete banner mutation
  const deleteBannerMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("marketing_banners")
        .delete()
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["marketing-banners"] });
      toast.success("Banner excluído!");
    },
  });

  // Create/Update popup mutation
  const savePopupMutation = useMutation({
    mutationFn: async (data: any) => {
      let imageUrl = data.image_url;

      if (popupFile) {
        imageUrl = await uploadImage(popupFile, "marketing-assets");
      }

      if (data.id) {
        const { error } = await supabase
          .from("marketing_popups")
          .update({ ...data, image_url: imageUrl })
          .eq("id", data.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("marketing_popups")
          .insert({ ...data, image_url: imageUrl });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["marketing-popups"] });
      toast.success("Pop-up salvo com sucesso!");
      setSelectedPopup(null);
      setPopupFile(null);
    },
    onError: (error) => {
      toast.error("Erro ao salvar pop-up");
      console.error(error);
    },
  });

  // Delete popup mutation
  const deletePopupMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("marketing_popups")
        .delete()
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["marketing-popups"] });
      toast.success("Pop-up excluído!");
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight bg-gradient-to-r from-purple-600 to-blue-600 bg-clip-text text-transparent">
          📢 Marketing
        </h1>
        <p className="text-muted-foreground">Gerenciar banners, pop-ups e notificações</p>
      </div>

      <Tabs defaultValue="banners" className="space-y-4">
        <TabsList>
          <TabsTrigger value="banners">Banners</TabsTrigger>
          <TabsTrigger value="popups">Pop-ups</TabsTrigger>
          <TabsTrigger value="notifications">Notificações</TabsTrigger>
        </TabsList>

        {/* Banners Tab */}
        <TabsContent value="banners" className="space-y-4">
          <div className="flex justify-end">
            <Dialog open={!!selectedBanner} onOpenChange={(open) => !open && setSelectedBanner(null)}>
              <DialogTrigger asChild>
                <Button onClick={() => setSelectedBanner({})}>
                  <Plus className="mr-2 h-4 w-4" />
                  Novo Banner
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl">
                <DialogHeader>
                  <DialogTitle>{selectedBanner?.id ? "Editar" : "Novo"} Banner</DialogTitle>
                </DialogHeader>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const formData = new FormData(e.currentTarget);
                    saveBannerMutation.mutate({
                      id: selectedBanner?.id,
                      title: formData.get("title"),
                      link_url: formData.get("link_url"),
                      position: formData.get("position"),
                      display_order: Number(formData.get("display_order")),
                      is_active: formData.get("is_active") === "on",
                      image_url: selectedBanner?.image_url,
                    });
                  }}
                  className="space-y-4"
                >
                  <div>
                    <Label htmlFor="title">Título</Label>
                    <Input id="title" name="title" defaultValue={selectedBanner?.title} required />
                  </div>
                  <div>
                    <Label htmlFor="image">Imagem</Label>
                    <Input
                      id="image"
                      type="file"
                      accept="image/*"
                      onChange={(e) => setBannerFile(e.target.files?.[0] || null)}
                    />
                    {selectedBanner?.image_url && !bannerFile && (
                      <img src={selectedBanner.image_url} alt="Preview" className="mt-2 h-24 rounded" />
                    )}
                  </div>
                  <div>
                    <Label htmlFor="link_url">Link (opcional)</Label>
                    <Input id="link_url" name="link_url" defaultValue={selectedBanner?.link_url} />
                  </div>
                  <div>
                    <Label htmlFor="position">Onde exibir</Label>
                    <Select name="position" defaultValue={selectedBanner?.position || "marketplace"}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="marketplace">Marketplace</SelectItem>
                        <SelectItem value="admin">Admin</SelectItem>
                        <SelectItem value="both">Ambos</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="display_order">Ordem</Label>
                    <Input
                      id="display_order"
                      name="display_order"
                      type="number"
                      defaultValue={selectedBanner?.display_order || 0}
                    />
                  </div>
                  <div className="flex items-center space-x-2">
                    <Switch id="is_active" name="is_active" defaultChecked={selectedBanner?.is_active !== false} />
                    <Label htmlFor="is_active">Ativo</Label>
                  </div>
                  <Button type="submit" className="w-full">Salvar Banner</Button>
                </form>
              </DialogContent>
            </Dialog>
          </div>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {banners?.map((banner) => (
              <Card key={banner.id}>
                <CardHeader className="p-0">
                  <img src={banner.image_url} alt={banner.title} className="w-full h-40 object-cover rounded-t-lg" />
                </CardHeader>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-medium">{banner.title}</h3>
                    <Badge variant={banner.is_active ? "default" : "secondary"}>
                      {banner.is_active ? "Ativo" : "Inativo"}
                    </Badge>
                  </div>
                  <p className="text-sm text-muted-foreground mb-3">{banner.position}</p>
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" onClick={() => setSelectedBanner(banner)}>
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button size="sm" variant="destructive" onClick={() => deleteBannerMutation.mutate(banner.id)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        {/* Popups Tab */}
        <TabsContent value="popups" className="space-y-4">
          <div className="flex justify-end">
            <Dialog open={!!selectedPopup} onOpenChange={(open) => !open && setSelectedPopup(null)}>
              <DialogTrigger asChild>
                <Button onClick={() => setSelectedPopup({})}>
                  <Plus className="mr-2 h-4 w-4" />
                  Novo Pop-up
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl">
                <DialogHeader>
                  <DialogTitle>{selectedPopup?.id ? "Editar" : "Novo"} Pop-up</DialogTitle>
                </DialogHeader>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const formData = new FormData(e.currentTarget);
                    savePopupMutation.mutate({
                      id: selectedPopup?.id,
                      title: formData.get("title"),
                      content: formData.get("content"),
                      button_text: formData.get("button_text"),
                      button_url: formData.get("button_url"),
                      position: formData.get("position"),
                      display_frequency: formData.get("display_frequency"),
                      is_active: formData.get("is_active") === "on",
                      image_url: selectedPopup?.image_url,
                    });
                  }}
                  className="space-y-4"
                >
                  <div>
                    <Label htmlFor="popup-title">Título</Label>
                    <Input id="popup-title" name="title" defaultValue={selectedPopup?.title} required />
                  </div>
                  <div>
                    <Label htmlFor="content">Conteúdo</Label>
                    <Textarea id="content" name="content" defaultValue={selectedPopup?.content} required />
                  </div>
                  <div>
                    <Label htmlFor="popup-image">Imagem (opcional)</Label>
                    <Input
                      id="popup-image"
                      type="file"
                      accept="image/*"
                      onChange={(e) => setPopupFile(e.target.files?.[0] || null)}
                    />
                  </div>
                  <div>
                    <Label htmlFor="button_text">Texto do Botão</Label>
                    <Input id="button_text" name="button_text" defaultValue={selectedPopup?.button_text || "Entendi"} />
                  </div>
                  <div>
                    <Label htmlFor="button_url">Link do Botão (opcional)</Label>
                    <Input id="button_url" name="button_url" defaultValue={selectedPopup?.button_url} />
                  </div>
                  <div>
                    <Label htmlFor="popup-position">Onde exibir</Label>
                    <Select name="position" defaultValue={selectedPopup?.position || "marketplace"}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="marketplace">Marketplace</SelectItem>
                        <SelectItem value="admin">Admin</SelectItem>
                        <SelectItem value="both">Ambos</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="display_frequency">Frequência</Label>
                    <Select name="display_frequency" defaultValue={selectedPopup?.display_frequency || "once"}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="once">Uma vez</SelectItem>
                        <SelectItem value="session">Por sessão</SelectItem>
                        <SelectItem value="always">Sempre</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Switch id="popup-active" name="is_active" defaultChecked={selectedPopup?.is_active !== false} />
                    <Label htmlFor="popup-active">Ativo</Label>
                  </div>
                  <Button type="submit" className="w-full">Salvar Pop-up</Button>
                </form>
              </DialogContent>
            </Dialog>
          </div>

          <div className="space-y-4">
            {popups?.map((popup) => (
              <Card key={popup.id}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle>{popup.title}</CardTitle>
                    <Badge variant={popup.is_active ? "default" : "secondary"}>
                      {popup.is_active ? "Ativo" : "Inativo"}
                    </Badge>
                  </div>
                  <CardDescription>{popup.position} • {popup.display_frequency}</CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="text-sm mb-4">{popup.content}</p>
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" onClick={() => setSelectedPopup(popup)}>
                      <Edit className="h-4 w-4 mr-2" />
                      Editar
                    </Button>
                    <Button size="sm" variant="destructive" onClick={() => deletePopupMutation.mutate(popup.id)}>
                      <Trash2 className="h-4 w-4 mr-2" />
                      Excluir
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        {/* Notifications Tab */}
        <TabsContent value="notifications" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Sistema de Notificações</CardTitle>
              <CardDescription>Em breve: criar e gerenciar notificações in-app</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-center p-8 text-muted-foreground">
                <Bell className="h-12 w-12" />
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}