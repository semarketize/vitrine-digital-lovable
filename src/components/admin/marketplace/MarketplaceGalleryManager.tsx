import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { 
  Plus, Trash2, Upload, Image as ImageIcon, 
  GripVertical, X, Loader2 
} from "lucide-react";
import { compressImage } from "@/lib/imageCompression";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";

interface MarketplaceGalleryManagerProps {
  storeId?: string;
  profileId?: string;
}

interface GalleryImage {
  id: string;
  image_url: string;
  caption: string | null;
  order_position: number;
  is_active: boolean;
}

export function MarketplaceGalleryManager({ storeId, profileId }: MarketplaceGalleryManagerProps) {
  const queryClient = useQueryClient();
  const [isUploading, setIsUploading] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingImage, setEditingImage] = useState<GalleryImage | null>(null);
  const [caption, setCaption] = useState("");

  // Fetch gallery images
  const { data: images, isLoading } = useQuery({
    queryKey: ["marketplace-gallery", storeId, profileId],
    queryFn: async () => {
      let query = supabase
        .from("marketplace_gallery")
        .select("*")
        .order("order_position");

      if (storeId) {
        query = query.eq("store_id", storeId);
      } else if (profileId) {
        query = query.eq("profile_id", profileId);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data as GalleryImage[];
    },
    enabled: !!(storeId || profileId),
  });

  // Upload mutation
  const uploadMutation = useMutation({
    mutationFn: async (file: File) => {
      // storeId is required for RLS policy on store-banners bucket
      if (!storeId) {
        throw new Error("Store ID é necessário para upload de imagens");
      }
      
      let compressedResult;
      try {
        compressedResult = await compressImage(file, "product");
      } catch (compressionError) {
        console.warn('Erro na compressão, usando arquivo original:', compressionError);
        // Fallback: use original file if compression fails
        compressedResult = { file };
      }
      
      // storeId MUST be first folder for RLS policy: (storage.foldername(name))[1]
      const fileName = `${storeId}/gallery/${Date.now()}-${Math.random().toString(36).substring(7)}.webp`;

      const { error: uploadError } = await supabase.storage
        .from("store-banners")
        .upload(fileName, compressedResult.file, { contentType: "image/webp" });

      if (uploadError) throw uploadError;

      const { data: urlData } = supabase.storage.from("store-banners").getPublicUrl(fileName);

      const { error: insertError } = await supabase
        .from("marketplace_gallery")
        .insert({
          store_id: storeId,
          profile_id: profileId || null,
          image_url: urlData.publicUrl,
          order_position: (images?.length || 0),
        });

      if (insertError) throw insertError;
    },
    onSuccess: () => {
      toast.success("Foto adicionada!");
      queryClient.invalidateQueries({ queryKey: ["marketplace-gallery", storeId, profileId] });
      queryClient.invalidateQueries({ queryKey: ["marketplace-gallery-count", profileId] });
    },
    onError: (error: any) => {
      toast.error(error.message || "Erro ao enviar foto");
    },
  });

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("marketplace_gallery")
        .delete()
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Foto removida!");
      queryClient.invalidateQueries({ queryKey: ["marketplace-gallery", storeId, profileId] });
      queryClient.invalidateQueries({ queryKey: ["marketplace-gallery-count", profileId] });
    },
  });

  // Update caption mutation
  const updateCaptionMutation = useMutation({
    mutationFn: async ({ id, caption }: { id: string; caption: string }) => {
      const { error } = await supabase
        .from("marketplace_gallery")
        .update({ caption })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Legenda atualizada!");
      queryClient.invalidateQueries({ queryKey: ["marketplace-gallery", storeId, profileId] });
      setDialogOpen(false);
      setEditingImage(null);
    },
  });

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files?.length) return;

    setIsUploading(true);
    try {
      for (const file of Array.from(files)) {
        await uploadMutation.mutateAsync(file);
      }
    } finally {
      setIsUploading(false);
      e.target.value = "";
    }
  };

  const handleEditCaption = (image: GalleryImage) => {
    setEditingImage(image);
    setCaption(image.caption || "");
    setDialogOpen(true);
  };

  const handleSaveCaption = () => {
    if (editingImage) {
      updateCaptionMutation.mutate({ id: editingImage.id, caption });
    }
  };

  return (
    <>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-lg flex items-center gap-2">
              <ImageIcon className="w-5 h-5 text-primary" />
              Galeria de Fotos
            </CardTitle>
            <CardDescription>
              Adicione fotos do seu negócio, equipe, ambiente e produtos
            </CardDescription>
          </div>
          <div>
            <input
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              id="gallery-upload"
              onChange={handleFileUpload}
              disabled={isUploading}
            />
            <label htmlFor="gallery-upload">
              <Button asChild disabled={isUploading}>
                <span>
                  {isUploading ? (
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  ) : (
                    <Plus className="w-4 h-4 mr-2" />
                  )}
                  Adicionar Fotos
                </span>
              </Button>
            </label>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="aspect-square bg-muted rounded-lg animate-pulse" />
              ))}
            </div>
          ) : !images || images.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground border-2 border-dashed rounded-lg">
              <ImageIcon className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p className="font-medium">Nenhuma foto adicionada</p>
              <p className="text-sm mt-1">
                Adicione fotos para mostrar seu negócio aos clientes
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {images.map((image) => (
                <div
                  key={image.id}
                  className="group relative aspect-square rounded-lg overflow-hidden bg-muted"
                >
                  <img
                    src={image.image_url}
                    alt={image.caption || "Foto da galeria"}
                    className="w-full h-full object-cover"
                  />
                  
                  {/* Overlay with actions */}
                  <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => handleEditCaption(image)}
                    >
                      Legenda
                    </Button>
                    <Button
                      variant="destructive"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => deleteMutation.mutate(image.id)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>

                  {/* Caption badge */}
                  {image.caption && (
                    <div className="absolute bottom-0 left-0 right-0 p-2 bg-gradient-to-t from-black/70 to-transparent">
                      <p className="text-white text-xs truncate">{image.caption}</p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {images && images.length > 0 && (
            <p className="text-sm text-muted-foreground mt-4 text-center">
              {images.length} {images.length === 1 ? "foto" : "fotos"} na galeria
            </p>
          )}
        </CardContent>
      </Card>

      {/* Edit Caption Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Editar Legenda</DialogTitle>
            <DialogDescription className="sr-only">
              Edite a legenda da imagem da galeria
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            {editingImage && (
              <div className="aspect-video rounded-lg overflow-hidden bg-muted">
                <img
                  src={editingImage.image_url}
                  alt="Preview"
                  className="w-full h-full object-cover"
                />
              </div>
            )}
            <div>
              <Label htmlFor="caption">Legenda</Label>
              <Input
                id="caption"
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                placeholder="Descreva a foto..."
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={handleSaveCaption} disabled={updateCaptionMutation.isPending}>
              Salvar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
