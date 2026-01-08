import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { AlertTriangle, CheckCircle2, Info, Loader2, Monitor, Smartphone, X } from "lucide-react";
import { validateImage, IMAGE_REQUIREMENTS, type ImageValidationResult } from "@/lib/imageValidation";
import { compressImage } from "@/lib/imageCompression";
import { resizeToAspectRatio } from "@/lib/imageResize";

interface StoreBanner {
  id: string;
  image_url: string;
  mobile_image_url?: string | null;
  link_url?: string | null;
}

interface EditBannerDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  banner: StoreBanner | null;
  onSuccess: () => void;
}

export const EditBannerDialog = ({ open, onOpenChange, banner, onSuccess }: EditBannerDialogProps) => {
  const [isLoading, setIsLoading] = useState(false);
  const [isCompressing, setIsCompressing] = useState(false);
  const [isCompressingMobile, setIsCompressingMobile] = useState(false);
  
  // Desktop image state
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [filePreview, setFilePreview] = useState<string | null>(null);
  const [validation, setValidation] = useState<ImageValidationResult | null>(null);
  
  // Mobile image state
  const [mobileFile, setMobileFile] = useState<File | null>(null);
  const [mobilePreview, setMobilePreview] = useState<string | null>(null);
  const [mobileValidation, setMobileValidation] = useState<ImageValidationResult | null>(null);
  
  // Link URL
  const [linkUrl, setLinkUrl] = useState("");
  
  // Track if mobile image should be removed
  const [removeMobileImage, setRemoveMobileImage] = useState(false);

  // Reset state when dialog opens/closes or banner changes
  useEffect(() => {
    if (open && banner) {
      setSelectedFile(null);
      setFilePreview(null);
      setValidation(null);
      setMobileFile(null);
      setMobilePreview(null);
      setMobileValidation(null);
      setLinkUrl(banner.link_url || "");
      setRemoveMobileImage(false);
      setIsCompressing(false);
      setIsCompressingMobile(false);
    }
  }, [open, banner]);

  // Handle desktop file preview
  useEffect(() => {
    if (selectedFile) {
      const url = URL.createObjectURL(selectedFile);
      setFilePreview(url);
      return () => URL.revokeObjectURL(url);
    }
    setFilePreview(null);
  }, [selectedFile]);

  // Handle mobile file preview
  useEffect(() => {
    if (mobileFile) {
      const url = URL.createObjectURL(mobileFile);
      setMobilePreview(url);
      return () => URL.revokeObjectURL(url);
    }
    setMobilePreview(null);
  }, [mobileFile]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    
    if (!file) {
      setSelectedFile(null);
      setValidation(null);
      return;
    }

    setIsCompressing(true);
    const toastId = toast.loading("Otimizando imagem desktop...");

    try {
      const compressionResult = await compressImage(file, 'banner');
      const resizedFile = await resizeToAspectRatio(compressionResult.file, 'desktop');
      
      setSelectedFile(resizedFile);
      
      const validationResult = await validateImage(resizedFile, IMAGE_REQUIREMENTS.standardBanner);
      setValidation(validationResult);
      
      toast.dismiss(toastId);
      toast.success(`✓ Imagem otimizada e ajustada para 1920x1080 (16:9)`);
      
      if (validationResult.severity === 'error') {
        toast.error(validationResult.message);
      }
    } catch (error) {
      toast.dismiss(toastId);
      toast.error("Erro ao processar imagem");
      console.error(error);
    } finally {
      setIsCompressing(false);
    }
  };

  const handleMobileFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    
    if (!file) {
      setMobileFile(null);
      setMobileValidation(null);
      return;
    }

    setIsCompressingMobile(true);
    const toastId = toast.loading("Otimizando imagem mobile...");

    try {
      const compressionResult = await compressImage(file, 'banner');
      const resizedFile = await resizeToAspectRatio(compressionResult.file, 'mobile');
      
      setMobileFile(resizedFile);
      setRemoveMobileImage(false);
      
      const validationResult = await validateImage(resizedFile, IMAGE_REQUIREMENTS.standardBannerMobile);
      setMobileValidation(validationResult);
      
      toast.dismiss(toastId);
      toast.success(`✓ Imagem mobile ajustada para 1080x500`);
      
      if (validationResult.severity === 'error') {
        toast.error(validationResult.message);
      }
    } catch (error) {
      toast.dismiss(toastId);
      toast.error("Erro ao processar imagem mobile");
      console.error(error);
    } finally {
      setIsCompressingMobile(false);
    }
  };

  const handleRemoveMobileImage = () => {
    setMobileFile(null);
    setMobilePreview(null);
    setMobileValidation(null);
    setRemoveMobileImage(true);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!banner) return;

    if (validation && validation.severity === 'error') {
      toast.error("Corrija os problemas da imagem antes de continuar");
      return;
    }

    setIsLoading(true);
    toast.loading("Salvando alterações...");

    try {
      let desktopUrl = banner.image_url;
      let mobileUrl: string | null = removeMobileImage ? null : (banner.mobile_image_url || null);

      // Upload new desktop image if selected
      if (selectedFile) {
        const fileExt = selectedFile.name.split('.').pop();
        const desktopFileName = `${banner.id}-${Date.now()}-desktop.${fileExt}`;

        const { error: uploadError } = await supabase.storage
          .from('store-banners')
          .upload(desktopFileName, selectedFile);

        if (uploadError) throw uploadError;

        const { data: { publicUrl } } = supabase.storage
          .from('store-banners')
          .getPublicUrl(desktopFileName);
        
        desktopUrl = publicUrl;
      }

      // Upload new mobile image if selected
      if (mobileFile) {
        const mobileExt = mobileFile.name.split('.').pop();
        const mobileFileName = `${banner.id}-${Date.now()}-mobile.${mobileExt}`;

        const { error: mobileUploadError } = await supabase.storage
          .from('store-banners')
          .upload(mobileFileName, mobileFile);

        if (mobileUploadError) throw mobileUploadError;

        const { data: { publicUrl } } = supabase.storage
          .from('store-banners')
          .getPublicUrl(mobileFileName);
        
        mobileUrl = publicUrl;
      }

      const { error } = await supabase
        .from("store_banners")
        .update({
          image_url: desktopUrl,
          mobile_image_url: mobileUrl,
          link_url: linkUrl || null,
        })
        .eq("id", banner.id);

      toast.dismiss();

      if (error) throw error;

      toast.success("Banner atualizado com sucesso!");
      onSuccess();
      onOpenChange(false);
    } catch (error) {
      toast.dismiss();
      toast.error("Erro ao atualizar banner");
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  if (!banner) return null;

  const currentDesktopImage = filePreview || banner.image_url;
  const currentMobileImage = removeMobileImage ? null : (mobilePreview || banner.mobile_image_url);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Editar Banner</DialogTitle>
          <DialogDescription className="sr-only">
            Editar banner da loja
          </DialogDescription>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Info Box */}
          <div className="p-3 bg-muted/50 rounded-lg border space-y-2">
            <div className="flex items-center gap-2 text-sm font-medium">
              <Info className="h-4 w-4 text-blue-500" />
              Como funciona o sistema de imagens
            </div>
            <ul className="text-xs text-muted-foreground space-y-1 ml-6 list-disc">
              <li><strong>Desktop:</strong> Exibida apenas em telas maiores que 768px</li>
              <li><strong>Mobile:</strong> Exibida apenas em celulares e tablets pequenos</li>
              <li>O sistema escolhe automaticamente a imagem correta</li>
            </ul>
          </div>

          {/* Desktop Image */}
          <div className="space-y-2">
            <Label htmlFor="banner_image" className="flex items-center gap-2">
              <Monitor className="h-4 w-4 text-blue-600" />
              Imagem Desktop
              <Badge variant="outline" className="text-xs">≥768px</Badge>
            </Label>
            <p className="text-xs text-muted-foreground">
              Recomendado: 1920x1080px (16:9) - Exibida APENAS em computadores e tablets grandes
            </p>
            
            {currentDesktopImage && (
              <div className="mt-2 space-y-2">
                <img 
                  src={currentDesktopImage} 
                  alt="Preview Desktop" 
                  className="w-full max-h-32 rounded border object-cover"
                />
                {!selectedFile && (
                  <p className="text-xs text-muted-foreground">Imagem atual</p>
                )}
              </div>
            )}
            
            <div className="relative">
              <Input 
                id="banner_image" 
                name="banner_image" 
                type="file" 
                accept="image/jpeg,image/jpg,image/png,image/webp"
                onChange={handleFileChange}
                disabled={isCompressing}
              />
              {isCompressing && (
                <div className="absolute right-3 top-1/2 -translate-y-1/2">
                  <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                </div>
              )}
            </div>
            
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

          {/* Mobile Image */}
          <div className="space-y-2">
            <Label htmlFor="mobile_banner_image" className="flex items-center gap-2">
              <Smartphone className="h-4 w-4 text-orange-600" />
              Imagem Mobile (opcional)
              <Badge variant="outline" className="text-xs">&lt;768px</Badge>
            </Label>
            <p className="text-xs text-muted-foreground">
              Recomendado: 1080x500px - Exibida APENAS em celulares. Se não informada, usa a desktop.
            </p>
            
            {currentMobileImage && (
              <div className="mt-2 space-y-2 relative">
                <img 
                  src={currentMobileImage} 
                  alt="Preview Mobile" 
                  className="w-48 max-h-32 rounded border object-cover"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="absolute top-1 right-1 h-6 w-6 p-0 bg-background/80 hover:bg-destructive hover:text-destructive-foreground"
                  onClick={handleRemoveMobileImage}
                >
                  <X className="h-3 w-3" />
                </Button>
                {!mobileFile && banner.mobile_image_url && !removeMobileImage && (
                  <p className="text-xs text-muted-foreground">Imagem atual</p>
                )}
              </div>
            )}
            
            <div className="relative">
              <Input 
                id="mobile_banner_image" 
                name="mobile_banner_image" 
                type="file" 
                accept="image/jpeg,image/jpg,image/png,image/webp"
                onChange={handleMobileFileChange}
                disabled={isCompressingMobile}
              />
              {isCompressingMobile && (
                <div className="absolute right-3 top-1/2 -translate-y-1/2">
                  <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                </div>
              )}
            </div>
            
            {mobileValidation && (
              <Alert variant={mobileValidation.severity === 'error' ? 'destructive' : 'default'} className="py-2">
                {mobileValidation.severity === 'error' ? (
                  <AlertTriangle className="h-4 w-4" />
                ) : mobileValidation.severity === 'warning' ? (
                  <AlertTriangle className="h-4 w-4 text-yellow-500" />
                ) : (
                  <CheckCircle2 className="h-4 w-4 text-green-500" />
                )}
                <AlertDescription className="text-xs">
                  {mobileValidation.message}
                </AlertDescription>
              </Alert>
            )}
          </div>

          {/* Link URL */}
          <div className="space-y-2">
            <Label htmlFor="link_url">URL de Destino (opcional)</Label>
            <Input 
              id="link_url" 
              name="link_url" 
              placeholder="https://..." 
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
            />
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button 
              type="submit" 
              disabled={isLoading || isCompressing || isCompressingMobile || (validation?.severity === 'error')}
            >
              {isLoading ? "Salvando..." : "Salvar"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
