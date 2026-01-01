import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Package, Wrench, Image as ImageIcon, Sparkles, X } from "lucide-react";
import { useMarketplaceProfile, MarketplaceItem } from "@/hooks/useMarketplaceProfile";
import { supabase } from "@/integrations/supabase/client";
import imageCompression from "browser-image-compression";
import { toast } from "sonner";

interface MarketplaceItemDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  profileId?: string;
  storeId?: string;
  editingItem: MarketplaceItem | null;
  businessType: string;
}

export function MarketplaceItemDialog({
  open,
  onOpenChange,
  profileId,
  storeId,
  editingItem,
  businessType,
}: MarketplaceItemDialogProps) {
  const { createItem, updateItem } = useMarketplaceProfile();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    item_type: businessType === 'service' ? 'service' : 'product',
    current_price: "",
    original_price: "",
    is_promotion: false,
    category: "",
    images: [] as string[],
    is_active: true,
  });

  useEffect(() => {
    if (editingItem) {
      setFormData({
        name: editingItem.name,
        description: editingItem.description || "",
        item_type: editingItem.item_type,
        current_price: editingItem.current_price.toString(),
        original_price: editingItem.original_price?.toString() || "",
        is_promotion: editingItem.is_promotion,
        category: editingItem.category || "",
        images: editingItem.images || [],
        is_active: editingItem.is_active,
      });
    } else {
      setFormData({
        name: "",
        description: "",
        item_type: businessType === 'service' ? 'service' : 'product',
        current_price: "",
        original_price: "",
        is_promotion: false,
        category: "",
        images: [],
        is_active: true,
      });
    }
  }, [editingItem, businessType, open]);

  const handleImageUpload = async (file: File) => {
    if (formData.images.length >= 5) {
      toast.error("Máximo de 5 imagens permitido");
      return;
    }

    if (!storeId) {
      toast.error("Store ID é necessário para upload de imagens");
      return;
    }

    setIsUploading(true);
    try {
      // Try compression with fallback
      let compressedFile: Blob;
      try {
        compressedFile = await imageCompression(file, {
          maxSizeMB: 0.5,
          maxWidthOrHeight: 800,
          useWebWorker: true,
        });
      } catch (compressionError) {
        console.warn('Erro na compressão com worker, tentando sem:', compressionError);
        try {
          compressedFile = await imageCompression(file, {
            maxSizeMB: 0.5,
            maxWidthOrHeight: 800,
            useWebWorker: false,
          });
        } catch {
          // Use original file if compression fails
          compressedFile = file;
        }
      }

      // Use storeId as prefix for RLS policy compliance
      const fileName = `${storeId}/${Date.now()}-${Math.random().toString(36).substring(7)}.webp`;
      
      const { error: uploadError } = await supabase.storage
        .from("product-images")
        .upload(fileName, compressedFile, { contentType: "image/webp", upsert: true });

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from("product-images")
        .getPublicUrl(fileName);

      setFormData(f => ({ ...f, images: [...f.images, publicUrl] }));
    } catch (error: any) {
      toast.error("Erro ao fazer upload: " + error.message);
    } finally {
      setIsUploading(false);
    }
  };

  const removeImage = (index: number) => {
    setFormData(f => ({
      ...f,
      images: f.images.filter((_, i) => i !== index),
    }));
  };

  const handleSubmit = async () => {
    if (!formData.name) {
      toast.error("Digite o nome do item");
      return;
    }
    if (!formData.current_price) {
      toast.error("Digite o preço");
      return;
    }

    setIsSubmitting(true);
    try {
      const data = {
        name: formData.name,
        description: formData.description || null,
        item_type: formData.item_type,
        current_price: parseFloat(formData.current_price),
        original_price: formData.original_price ? parseFloat(formData.original_price) : null,
        is_promotion: formData.is_promotion,
        category: formData.category || null,
        images: formData.images,
        is_active: formData.is_active,
      };

      if (editingItem) {
        await updateItem({ id: editingItem.id, ...data });
      } else {
        await createItem(data);
      }
      
      onOpenChange(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  const isService = formData.item_type === 'service';
  const showTypeSelector = businessType === 'both';

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {editingItem ? 'Editar' : 'Adicionar'} {isService ? 'Serviço' : 'Produto'}
          </DialogTitle>
          <DialogDescription>
            {isService 
              ? 'Configure os detalhes do serviço' 
              : 'Configure os detalhes do produto'}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Type Selector (only for 'both' type) */}
          {showTypeSelector && (
            <div className="space-y-2">
              <Label>Tipo</Label>
              <RadioGroup
                value={formData.item_type}
                onValueChange={(v) => setFormData(f => ({ ...f, item_type: v }))}
                className="flex gap-4"
              >
                <Label
                  htmlFor="item-product"
                  className={`flex items-center gap-2 p-3 border rounded-lg cursor-pointer flex-1 ${
                    formData.item_type === 'product' ? 'border-primary bg-primary/5' : ''
                  }`}
                >
                  <RadioGroupItem value="product" id="item-product" />
                  <Package className="w-4 h-4" />
                  Produto
                </Label>
                <Label
                  htmlFor="item-service"
                  className={`flex items-center gap-2 p-3 border rounded-lg cursor-pointer flex-1 ${
                    formData.item_type === 'service' ? 'border-primary bg-primary/5' : ''
                  }`}
                >
                  <RadioGroupItem value="service" id="item-service" />
                  <Wrench className="w-4 h-4" />
                  Serviço
                </Label>
              </RadioGroup>
            </div>
          )}

          {/* Name */}
          <div className="space-y-2">
            <Label htmlFor="name">Nome *</Label>
            <Input
              id="name"
              placeholder={isService ? "Ex: Corte de Cabelo" : "Ex: Camiseta Básica"}
              value={formData.name}
              onChange={e => setFormData(f => ({ ...f, name: e.target.value }))}
            />
          </div>

          {/* Description */}
          <div className="space-y-2">
            <Label htmlFor="description">Descrição</Label>
            <Textarea
              id="description"
              rows={2}
              placeholder="Descreva o item..."
              value={formData.description}
              onChange={e => setFormData(f => ({ ...f, description: e.target.value }))}
            />
          </div>

          {/* Category */}
          <div className="space-y-2">
            <Label htmlFor="category">Categoria</Label>
            <Input
              id="category"
              placeholder="Ex: Masculino, Feminino, Combo..."
              value={formData.category}
              onChange={e => setFormData(f => ({ ...f, category: e.target.value }))}
            />
          </div>

          {/* Prices */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="current_price">Preço Atual *</Label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">R$</span>
                <Input
                  id="current_price"
                  type="number"
                  step="0.01"
                  min="0"
                  className="pl-10"
                  placeholder="0,00"
                  value={formData.current_price}
                  onChange={e => setFormData(f => ({ ...f, current_price: e.target.value }))}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="original_price">Preço Original</Label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">R$</span>
                <Input
                  id="original_price"
                  type="number"
                  step="0.01"
                  min="0"
                  className="pl-10"
                  placeholder="0,00"
                  value={formData.original_price}
                  onChange={e => setFormData(f => ({ ...f, original_price: e.target.value }))}
                />
              </div>
            </div>
          </div>

          {/* Promotion Toggle */}
          <div className="flex items-center justify-between p-3 border rounded-lg">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-orange-500" />
              <div>
                <Label>Em Promoção</Label>
                <p className="text-xs text-muted-foreground">
                  Destacar na seção "Ofertas do Dia"
                </p>
              </div>
            </div>
            <Switch
              checked={formData.is_promotion}
              onCheckedChange={v => setFormData(f => ({ ...f, is_promotion: v }))}
            />
          </div>

          {/* Promotion Preview */}
          {formData.is_promotion && formData.original_price && formData.current_price && (
            <div className="p-3 bg-orange-50 dark:bg-orange-950/20 rounded-lg flex items-center gap-2">
              <Badge className="bg-orange-500">
                -{Math.round(((parseFloat(formData.original_price) - parseFloat(formData.current_price)) / parseFloat(formData.original_price)) * 100)}%
              </Badge>
              <span className="text-sm">de desconto</span>
            </div>
          )}

          {/* Images */}
          <div className="space-y-2">
            <Label>Imagens (até 5)</Label>
            <div className="grid grid-cols-5 gap-2">
              {formData.images.map((img, i) => (
                <div key={i} className="relative aspect-square rounded-lg overflow-hidden bg-muted">
                  <img src={img} alt="" className="w-full h-full object-cover" />
                  <Button
                    variant="destructive"
                    size="icon"
                    className="absolute top-1 right-1 w-5 h-5"
                    onClick={() => removeImage(i)}
                  >
                    <X className="w-3 h-3" />
                  </Button>
                </div>
              ))}
              {formData.images.length < 5 && (
                <label className="aspect-square rounded-lg border-2 border-dashed flex items-center justify-center cursor-pointer hover:bg-muted/50 transition-colors">
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    disabled={isUploading}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleImageUpload(file);
                    }}
                  />
                  <ImageIcon className="w-5 h-5 text-muted-foreground" />
                </label>
              )}
            </div>
          </div>

          {/* Active Toggle */}
          <div className="flex items-center justify-between">
            <Label>Ativo</Label>
            <Switch
              checked={formData.is_active}
              onCheckedChange={v => setFormData(f => ({ ...f, is_active: v }))}
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button onClick={handleSubmit} disabled={isSubmitting}>
            {isSubmitting ? "Salvando..." : editingItem ? "Salvar" : "Adicionar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
