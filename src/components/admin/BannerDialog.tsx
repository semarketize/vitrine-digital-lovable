import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { AlertTriangle, CheckCircle2, Loader2 } from "lucide-react";
import { validateImage, IMAGE_REQUIREMENTS, formatDimensionsHint, type ImageValidationResult } from "@/lib/imageValidation";
import { compressImage, formatFileSize } from "@/lib/imageCompression";

interface BannerDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  storeId?: string;
  onSuccess: () => void;
}

export const BannerDialog = ({ open, onOpenChange, storeId, onSuccess }: BannerDialogProps) => {
  const [isLoading, setIsLoading] = useState(false);
  const [isCompressing, setIsCompressing] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [filePreview, setFilePreview] = useState<string | null>(null);
  const [validation, setValidation] = useState<ImageValidationResult | null>(null);

  // Reset state when dialog closes
  useEffect(() => {
    if (!open) {
      setSelectedFile(null);
      setFilePreview(null);
      setValidation(null);
      setIsCompressing(false);
    }
  }, [open]);

  // Handle file preview
  useEffect(() => {
    if (selectedFile) {
      const url = URL.createObjectURL(selectedFile);
      setFilePreview(url);
      return () => URL.revokeObjectURL(url);
    }
    setFilePreview(null);
  }, [selectedFile]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    
    if (!file) {
      setSelectedFile(null);
      setValidation(null);
      return;
    }

    setIsCompressing(true);
    const toastId = toast.loading("Otimizando imagem...");

    try {
      const compressionResult = await compressImage(file, 'banner');
      const compressedFile = compressionResult.file;
      
      setSelectedFile(compressedFile);
      
      // Validate compressed file
      const validationResult = await validateImage(compressedFile, IMAGE_REQUIREMENTS.storeBanner);
      setValidation(validationResult);
      
      toast.dismiss(toastId);
      
      if (compressionResult.savings > 0) {
        toast.success(`✓ Imagem otimizada: ${formatFileSize(compressionResult.originalSize)} → ${formatFileSize(compressionResult.compressedSize)} (${compressionResult.savings}% menor)`);
      }
      
      if (validationResult.severity === 'error') {
        toast.error(validationResult.message);
      } else if (validationResult.severity === 'warning') {
        toast.warning(validationResult.message);
      }
    } catch (error) {
      toast.dismiss(toastId);
      toast.error("Erro ao processar imagem");
      console.error(error);
    } finally {
      setIsCompressing(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!storeId) return;

    if (!selectedFile) {
      toast.error("Por favor, selecione uma imagem");
      return;
    }

    // Block submission if validation failed
    if (validation && validation.severity === 'error') {
      toast.error("Corrija os problemas da imagem antes de continuar");
      return;
    }

    setIsLoading(true);
    const formData = new FormData(e.currentTarget);

    const fileExt = selectedFile.name.split('.').pop();
    const fileName = `${storeId}-${Date.now()}.${fileExt}`;

    toast.loading("Fazendo upload do banner...");

    const { error: uploadError } = await supabase.storage
      .from('store-banners')
      .upload(fileName, selectedFile);

    if (uploadError) {
      toast.dismiss();
      toast.error("Erro ao fazer upload: " + uploadError.message);
      setIsLoading(false);
      return;
    }

    const { data: { publicUrl } } = supabase.storage
      .from('store-banners')
      .getPublicUrl(fileName);

    // Get the highest order_position
    const { data: existingBanners } = await supabase
      .from("store_banners")
      .select("order_position")
      .eq("store_id", storeId)
      .order("order_position", { ascending: false })
      .limit(1);

    const nextPosition = existingBanners && existingBanners.length > 0 
      ? (existingBanners[0].order_position || 0) + 1 
      : 0;

    const { error } = await supabase
      .from("store_banners")
      .insert({
        store_id: storeId,
        image_url: publicUrl,
        link_url: formData.get("link_url") as string || null,
        order_position: nextPosition,
      });

    toast.dismiss();

    if (error) {
      toast.error("Erro ao adicionar banner");
    } else {
      toast.success("Banner adicionado com sucesso!");
      onSuccess();
      onOpenChange(false);
    }

    setIsLoading(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Adicionar Banner</DialogTitle>
          <DialogDescription className="sr-only">
            Adicionar banner à loja
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="banner_image">Imagem do Banner *</Label>
            <div className="relative">
              <Input 
                id="banner_image" 
                name="banner_image" 
                type="file" 
                accept="image/jpeg,image/jpg,image/png,image/webp"
                onChange={handleFileChange}
                required 
                disabled={isCompressing}
              />
              {isCompressing && (
                <div className="absolute right-3 top-1/2 -translate-y-1/2">
                  <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                </div>
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              {formatDimensionsHint(IMAGE_REQUIREMENTS.storeBanner)}
            </p>
            
            {filePreview && (
              <div className="mt-2 space-y-2">
                <img 
                  src={filePreview} 
                  alt="Preview" 
                  className="h-24 rounded border object-cover"
                />
                {validation && (
                  <Alert variant={validation.severity === 'error' ? 'destructive' : 'default'} className="py-2">
                    {validation.severity === 'error' ? (
                      <AlertTriangle className="h-4 w-4" />
                    ) : validation.severity === 'warning' ? (
                      <AlertTriangle className="h-4 w-4 text-yellow-500" />
                    ) : (
                      <CheckCircle2 className="h-4 w-4 text-green-500" />
                    )}
                    <AlertDescription className="text-xs">
                      {validation.message}
                    </AlertDescription>
                  </Alert>
                )}
              </div>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="link_url">URL de Destino (opcional)</Label>
            <Input id="link_url" name="link_url" placeholder="https://..." />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button 
              type="submit" 
              disabled={isLoading || isCompressing || (validation?.severity === 'error')}
            >
              {isLoading ? "Adicionando..." : "Adicionar"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
