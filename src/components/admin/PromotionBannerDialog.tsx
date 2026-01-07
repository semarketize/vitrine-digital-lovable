import { useState, useEffect } from "react";
import { useMutation } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { Upload, Trash2, AlertCircle, Monitor, Smartphone } from "lucide-react";
import { compressImage } from "@/lib/imageCompression";

interface PromotionBanner {
  id: string;
  title: string | null;
  image_url: string;
  mobile_image_url?: string | null;
  destination_type: string;
  destination_url: string | null;
  destination_message: string | null;
  order_position: number;
  is_active: boolean;
}

interface PromotionBannerDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  storeId: string;
  banner: PromotionBanner | null;
  onSuccess: () => void;
}

export function PromotionBannerDialog({
  open,
  onOpenChange,
  storeId,
  banner,
  onSuccess,
}: PromotionBannerDialogProps) {
  const [formData, setFormData] = useState({
    title: "",
    image_url: "",
    mobile_image_url: "",
    destination_type: "whatsapp" as string,
    destination_url: "",
    destination_message: "",
    is_active: true,
  });
  const [imageAspectWarning, setImageAspectWarning] = useState(false);

  useEffect(() => {
    if (banner) {
      setFormData({
        title: banner.title || "",
        image_url: banner.image_url,
        mobile_image_url: banner.mobile_image_url || "",
        destination_type: banner.destination_type,
        destination_url: banner.destination_url || "",
        destination_message: banner.destination_message || "",
        is_active: banner.is_active,
      });
    } else {
      setFormData({
        title: "",
        image_url: "",
        mobile_image_url: "",
        destination_type: "whatsapp",
        destination_url: "",
        destination_message: "",
        is_active: true,
      });
    }
    setImageAspectWarning(false);
  }, [banner, open]);

  const checkDuplicateBanner = async (imageUrl: string): Promise<boolean> => {
    const { data } = await supabase
      .from("promotion_banners")
      .select("id")
      .eq("store_id", storeId)
      .eq("image_url", imageUrl)
      .neq("id", banner?.id || "")
      .maybeSingle();
    
    return !!data;
  };

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (!formData.image_url) {
        throw new Error("Imagem desktop é obrigatória");
      }

      // Check for duplicates
      const isDuplicate = await checkDuplicateBanner(formData.image_url);
      if (isDuplicate) {
        throw new Error("Este banner já foi adicionado à loja");
      }

      const data = {
        store_id: storeId,
        title: formData.title || null,
        image_url: formData.image_url,
        mobile_image_url: formData.mobile_image_url || null,
        destination_type: formData.destination_type,
        destination_url: formData.destination_url || null,
        destination_message: formData.destination_message || null,
        is_active: formData.is_active,
      };

      if (banner) {
        const { error } = await supabase
          .from("promotion_banners")
          .update(data)
          .eq("id", banner.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("promotion_banners")
          .insert(data);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      toast.success(banner ? "Banner atualizado!" : "Banner criado!");
      onSuccess();
    },
    onError: (error: Error) => {
      toast.error(error.message || "Erro ao salvar");
    },
  });

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>, type: 'desktop' | 'mobile') => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      // Check image aspect ratio for desktop (should be ~16:9)
      if (type === 'desktop') {
        const img = new Image();
        const objectUrl = URL.createObjectURL(file);
        
        img.onload = async () => {
          const aspectRatio = img.width / img.height;
          const is16by9 = aspectRatio >= 1.5 && aspectRatio <= 2.0; // ~16:9 tolerance
          setImageAspectWarning(!is16by9);
          URL.revokeObjectURL(objectUrl);
        };
        img.src = objectUrl;
      }

      const result = await compressImage(file, "product");
      const fileName = `${storeId}/promo-banner-${type}-${Date.now()}.webp`;

      const { error: uploadError } = await supabase.storage
        .from("marketing-assets")
        .upload(fileName, result.file, { contentType: "image/webp", upsert: true });

      if (uploadError) throw uploadError;

      const { data: urlData } = supabase.storage.from("marketing-assets").getPublicUrl(fileName);
      
      if (type === 'desktop') {
        setFormData({ ...formData, image_url: urlData.publicUrl });
      } else {
        setFormData({ ...formData, mobile_image_url: urlData.publicUrl });
      }
      toast.success(`Imagem ${type === 'desktop' ? 'desktop' : 'mobile'} enviada!`);
    } catch (error) {
      toast.error("Erro ao enviar imagem");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {banner ? "Editar Banner Promocional" : "Novo Banner Promocional"}
          </DialogTitle>
          <DialogDescription className="sr-only">
            Gerenciar banner promocional
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Desktop Image */}
          <div className="space-y-2">
            <Label className="flex items-center gap-2">
              <Monitor className="h-4 w-4" />
              Imagem Desktop *
            </Label>
            <p className="text-xs text-muted-foreground">
              Recomendado: 1920x1080px (proporção 16:9)
            </p>
            {formData.image_url ? (
              <div className="relative w-full max-w-xs mx-auto">
                <div className="aspect-[16/9] rounded-xl overflow-hidden bg-muted border-2 border-dashed border-orange-300">
                  <img
                    src={formData.image_url}
                    alt="Preview Desktop"
                    className="w-full h-full object-cover"
                  />
                </div>
                <Button
                  variant="destructive"
                  size="icon"
                  className="absolute -top-2 -right-2 h-7 w-7"
                  onClick={() => setFormData({ ...formData, image_url: "" })}
                >
                  <Trash2 className="h-3 w-3" />
                </Button>
              </div>
            ) : (
              <label className="flex flex-col items-center justify-center w-full max-w-xs mx-auto aspect-[16/9] border-2 border-dashed rounded-xl cursor-pointer hover:bg-muted/50 border-orange-300">
                <Upload className="h-6 w-6 text-muted-foreground mb-1" />
                <span className="text-xs text-muted-foreground text-center px-2">
                  Enviar imagem 16:9
                </span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleImageUpload(e, 'desktop')}
                />
              </label>
            )}
            {imageAspectWarning && (
              <div className="flex items-center gap-2 text-amber-600 text-xs mt-2">
                <AlertCircle className="h-4 w-4" />
                <span>Imagem fora da proporção 16:9 recomendada.</span>
              </div>
            )}
          </div>

          {/* Mobile Image */}
          <div className="space-y-2">
            <Label className="flex items-center gap-2">
              <Smartphone className="h-4 w-4" />
              Imagem Mobile (opcional)
            </Label>
            <p className="text-xs text-muted-foreground">
              Recomendado: 1080x1920px (proporção 9:16 vertical)
            </p>
            {formData.mobile_image_url ? (
              <div className="relative w-24 mx-auto">
                <div className="aspect-[9/16] rounded-xl overflow-hidden bg-muted border-2 border-dashed border-blue-300">
                  <img
                    src={formData.mobile_image_url}
                    alt="Preview Mobile"
                    className="w-full h-full object-cover"
                  />
                </div>
                <Button
                  variant="destructive"
                  size="icon"
                  className="absolute -top-2 -right-2 h-7 w-7"
                  onClick={() => setFormData({ ...formData, mobile_image_url: "" })}
                >
                  <Trash2 className="h-3 w-3" />
                </Button>
              </div>
            ) : (
              <label className="flex flex-col items-center justify-center w-24 mx-auto aspect-[9/16] border-2 border-dashed rounded-xl cursor-pointer hover:bg-muted/50 border-blue-300">
                <Upload className="h-6 w-6 text-muted-foreground mb-1" />
                <span className="text-xs text-muted-foreground text-center px-2">
                  Enviar imagem 9:16
                </span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleImageUpload(e, 'mobile')}
                />
              </label>
            )}
          </div>

          {/* Title */}
          <div className="space-y-2">
            <Label>Título (opcional)</Label>
            <Input
              placeholder="Ex: Super Promoção"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
            />
          </div>

          {/* Destination Type */}
          <div className="space-y-2">
            <Label>Destino ao clicar</Label>
            <Select
              value={formData.destination_type}
              onValueChange={(value) => setFormData({ ...formData, destination_type: value })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="whatsapp">WhatsApp</SelectItem>
                <SelectItem value="store">Vitrine</SelectItem>
                <SelectItem value="external_url">URL Externa</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Conditional fields */}
          {formData.destination_type === "whatsapp" && (
            <div className="space-y-2">
              <Label>Mensagem personalizada</Label>
              <Textarea
                placeholder="Olá! Vi a promoção e gostaria de saber mais."
                value={formData.destination_message}
                onChange={(e) => setFormData({ ...formData, destination_message: e.target.value })}
              />
            </div>
          )}

          {formData.destination_type === "external_url" && (
            <div className="space-y-2">
              <Label>URL</Label>
              <Input
                placeholder="https://..."
                value={formData.destination_url}
                onChange={(e) => setFormData({ ...formData, destination_url: e.target.value })}
              />
            </div>
          )}

          {/* Active */}
          <div className="flex items-center justify-between">
            <Label>Ativo</Label>
            <Switch
              checked={formData.is_active}
              onCheckedChange={(checked) => setFormData({ ...formData, is_active: checked })}
            />
          </div>

          {/* Actions */}
          <div className="flex gap-2 pt-4">
            <Button variant="outline" className="flex-1" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button
              className="flex-1"
              onClick={() => saveMutation.mutate()}
              disabled={saveMutation.isPending || !formData.image_url}
            >
              {saveMutation.isPending ? "Salvando..." : "Salvar"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
