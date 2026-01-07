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
import { Upload, Trash2 } from "lucide-react";
import { compressImage } from "@/lib/imageCompression";

interface Highlight {
  id: string;
  title: string | null;
  image_url: string;
  destination_type: string;
  destination_url: string | null;
  destination_message: string | null;
  order_position: number;
  is_active: boolean;
}

interface MarketplaceHighlightDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  storeId?: string;
  profileId?: string;
  highlight: Highlight | null;
  onSuccess: () => void;
}

export function MarketplaceHighlightDialog({
  open,
  onOpenChange,
  storeId,
  profileId,
  highlight,
  onSuccess,
}: MarketplaceHighlightDialogProps) {
  const [formData, setFormData] = useState({
    title: "",
    image_url: "",
    destination_type: "whatsapp" as string,
    destination_url: "",
    destination_message: "",
    is_active: true,
  });

  useEffect(() => {
    if (highlight) {
      setFormData({
        title: highlight.title || "",
        image_url: highlight.image_url,
        destination_type: highlight.destination_type,
        destination_url: highlight.destination_url || "",
        destination_message: highlight.destination_message || "",
        is_active: highlight.is_active,
      });
    } else {
      setFormData({
        title: "",
        image_url: "",
        destination_type: "whatsapp",
        destination_url: "",
        destination_message: "",
        is_active: true,
      });
    }
  }, [highlight, open]);

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (!formData.image_url) {
        throw new Error("Imagem é obrigatória");
      }

      // We need at least one of storeId or profileId
      if (!storeId && !profileId) {
        throw new Error("storeId ou profileId é obrigatório");
      }

      const data = {
        store_id: storeId || null,
        profile_id: profileId || null,
        title: formData.title || null,
        image_url: formData.image_url,
        destination_type: formData.destination_type,
        destination_url: formData.destination_url || null,
        destination_message: formData.destination_message || null,
        is_active: formData.is_active,
      };

      if (highlight) {
        const { error } = await supabase
          .from("marketplace_highlights")
          .update(data)
          .eq("id", highlight.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("marketplace_highlights")
          .insert(data);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      toast.success(highlight ? "Destaque atualizado!" : "Destaque criado!");
      onSuccess();
    },
    onError: (error: Error) => {
      toast.error(error.message || "Erro ao salvar");
    },
  });

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!storeId) {
      toast.error("Store ID é necessário para upload de imagens");
      return;
    }

    try {
      let result;
      try {
        result = await compressImage(file, "product");
      } catch (compressionError) {
        console.warn('Erro na compressão, usando arquivo original:', compressionError);
        // Fallback: use original file if compression fails
        result = { file };
      }

      // Use storeId as prefix for RLS policy compliance
      const fileName = `${storeId}/highlight-${Date.now()}.webp`;

      // Use store-banners bucket which allows store owners to upload
      const { error: uploadError } = await supabase.storage
        .from("store-banners")
        .upload(fileName, result.file, { contentType: "image/webp", upsert: true });

      if (uploadError) throw uploadError;

      const { data: urlData } = supabase.storage.from("store-banners").getPublicUrl(fileName);
      
      setFormData({ ...formData, image_url: urlData.publicUrl });
      toast.success("Imagem enviada!");
    } catch (error: any) {
      toast.error(error.message || "Erro ao enviar imagem");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>
            {highlight ? "Editar Destaque" : "Novo Destaque"}
          </DialogTitle>
          <DialogDescription className="sr-only">
            Gerenciar destaque do marketplace
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Image */}
          <div className="space-y-2">
            <Label>Banner *</Label>
            <p className="text-xs text-muted-foreground">
              Recomendado: 1920x1080px (proporção 16:9)
            </p>
            {formData.image_url ? (
              <div className="relative aspect-[16/7] rounded-lg overflow-hidden bg-muted">
                <img
                  src={formData.image_url}
                  alt="Preview"
                  className="w-full h-full object-cover"
                />
                <Button
                  variant="destructive"
                  size="icon"
                  className="absolute top-2 right-2"
                  onClick={() => setFormData({ ...formData, image_url: "" })}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ) : (
              <label className="flex flex-col items-center justify-center w-full aspect-[16/7] border-2 border-dashed rounded-lg cursor-pointer hover:bg-muted/50">
                <Upload className="h-8 w-8 text-muted-foreground mb-2" />
                <span className="text-sm text-muted-foreground">
                  Clique para enviar o banner
                </span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleImageUpload}
                />
              </label>
            )}
          </div>

          {/* Title */}
          <div className="space-y-2">
            <Label>Título (opcional)</Label>
            <Input
              placeholder="Ex: Novidades da semana"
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
                placeholder="Olá! Vi seu destaque e gostaria de saber mais."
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
