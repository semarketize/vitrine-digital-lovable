import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useQuery } from "@tanstack/react-query";
import { X, Upload, ChevronUp, ChevronDown, Star, AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { ProductVariantsManager } from "./ProductVariantsManager";
import { AttributeType } from "./VariantAttributeTypeDialog";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { compressImage, formatFileSize } from "@/lib/imageCompression";

import type { DuplicateProductData } from "@/pages/admin/Products";

interface ProductDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  productId: string | null;
  storeId?: string;
  onSuccess: () => void;
  duplicateData?: DuplicateProductData | null;
}

export const ProductDialog = ({ open, onOpenChange, productId, storeId, onSuccess, duplicateData }: ProductDialogProps) => {
  const [isLoading, setIsLoading] = useState(false);
  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [imagePreviews, setImagePreviews] = useState<string[]>([]);
  const [existingImages, setExistingImages] = useState<any[]>([]);
  const [trackStock, setTrackStock] = useState(true);
  const [discountActive, setDiscountActive] = useState(false);
  const [minimumQuantityEnabled, setMinimumQuantityEnabled] = useState(false);
  const [hasVariants, setHasVariants] = useState(false);
  const [attributeTypes, setAttributeTypes] = useState<AttributeType[]>([]);
  const [variants, setVariants] = useState<any[]>([]);

  const { data: product } = useQuery({
    queryKey: ["product", productId],
    enabled: !!productId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select("*, product_images(*)")
        .eq("id", productId!)
        .single();
      if (error) throw error;
      return data;
    },
  });

  // Fetch product variants when editing
  const { data: existingVariants } = useQuery({
    queryKey: ["product-variants", productId],
    enabled: !!productId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("product_variants")
        .select("*")
        .eq("product_id", productId!)
        .order("order_position");
      if (error) throw error;
      return data || [];
    },
  });

  const { data: store } = useQuery({
    queryKey: ["store", storeId],
    enabled: !!storeId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("stores")
        .select("enable_gender_filter, minimum_order_enabled")
        .eq("id", storeId!)
        .single();
      if (error) throw error;
      return data;
    },
  });

  const { data: categories } = useQuery({
    queryKey: ["categories", storeId],
    enabled: !!storeId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("product_categories")
        .select("*")
        .eq("store_id", storeId!)
        .order("order_position");
      if (error) throw error;
      return data;
    },
  });

  // Reset form when dialog closes
  useEffect(() => {
    if (!open) {
      setImageFiles([]);
      setImagePreviews([]);
      setExistingImages([]);
      setTrackStock(true);
      setDiscountActive(false);
      setMinimumQuantityEnabled(false);
      setHasVariants(false);
      setAttributeTypes([]);
      setVariants([]);
    }
  }, [open]);

  // Load duplicate data when provided
  useEffect(() => {
    if (duplicateData && !productId) {
      setDiscountActive(duplicateData.discount_active);
      setMinimumQuantityEnabled(duplicateData.minimum_order_quantity > 1);
      setHasVariants(duplicateData.has_variants);
      setAttributeTypes(duplicateData.variant_attribute_types || []);
      setVariants(duplicateData.variants || []);
      setTrackStock(false); // Start with no stock tracking for duplicates
    }
  }, [duplicateData, productId]);

  useEffect(() => {
    if (product?.product_images) {
      setExistingImages(product.product_images.sort((a: any, b: any) => a.order_position - b.order_position));
    }
    if (product?.stock_quantity !== null && product?.stock_quantity !== undefined) {
      setTrackStock(true);
    } else {
      setTrackStock(false);
    }
    if ((product as any)?.discount_active !== undefined) {
      setDiscountActive((product as any).discount_active);
    }
    if ((product as any)?.minimum_order_quantity && (product as any).minimum_order_quantity > 1) {
      setMinimumQuantityEnabled(true);
    } else {
      setMinimumQuantityEnabled(false);
    }
    if ((product as any)?.has_variants) {
      setHasVariants(true);
      setAttributeTypes((product as any).variant_attribute_types || []);
      
      // Load existing variants
      if (existingVariants && existingVariants.length > 0) {
        const mappedVariants = existingVariants.map((v: any) => ({
          id: v.id,
          sku: v.sku,
          variant_name: v.variant_name,
          attributes: v.attributes,
          stock_quantity: v.stock_quantity,
          price_adjustment: v.price_adjustment || 0,
          image_url: v.image_url,
          is_active: v.is_active,
          track_stock: v.stock_quantity !== null,
        }));
        setVariants(mappedVariants);
      }
    }
  }, [product, existingVariants]);

  const [isCompressing, setIsCompressing] = useState(false);
  const [activeTab, setActiveTab] = useState("basic");
  const [validationErrors, setValidationErrors] = useState<string[]>([]);

  // Helper function to compress with timeout
  const compressWithTimeout = async (file: File, timeout = 30000): Promise<any> => {
    return Promise.race([
      compressImage(file, 'product'),
      new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Tempo limite de compressão excedido')), timeout)
      )
    ]);
  };

  const handleImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const allowedTypes = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
    const maxSize = 10 * 1024 * 1024; // 10MB max before compression
    
    const validFiles: File[] = [];
    const errors: string[] = [];

    files.forEach((file) => {
      if (!allowedTypes.includes(file.type)) {
        errors.push(`${file.name}: Formato inválido (use JPG, PNG ou WEBP)`);
      } else if (file.size > maxSize) {
        errors.push(`${file.name}: Arquivo muito grande (máx. 10MB)`);
      } else {
        validFiles.push(file);
      }
    });

    if (errors.length > 0) {
      toast.error(errors.join("\n"), { duration: 5000 });
    }

    if (validFiles.length === 0) {
      e.target.value = "";
      return;
    }

    setIsCompressing(true);
    const toastId = toast.loading(`Otimizando ${validFiles.length} imagem(ns)...`);

    try {
      const compressedFiles: File[] = [];
      const newPreviews: string[] = [];
      let totalOriginal = 0;
      let totalCompressed = 0;

      for (const file of validFiles) {
        try {
          const result = await compressWithTimeout(file, 30000);
          compressedFiles.push(result.file);
          totalOriginal += result.originalSize;
          totalCompressed += result.compressedSize;

          // Generate preview synchronously to ensure order
          const preview = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(reader.result as string);
            reader.onerror = () => reject(new Error('Erro ao ler imagem'));
            reader.readAsDataURL(result.file);
          });
          newPreviews.push(preview);
        } catch (fileError) {
          console.error(`Erro ao processar ${file.name}:`, fileError);
          toast.error(`Erro ao processar ${file.name}`);
        }
      }

      if (compressedFiles.length > 0) {
        setImageFiles((prev) => [...prev, ...compressedFiles]);
        setImagePreviews((prev) => [...prev, ...newPreviews]);

        const savings = totalOriginal > 0 
          ? Math.round(((totalOriginal - totalCompressed) / totalOriginal) * 100)
          : 0;

        toast.dismiss(toastId);
        if (savings > 0) {
          toast.success(`✓ Imagens otimizadas: ${formatFileSize(totalOriginal)} → ${formatFileSize(totalCompressed)} (${savings}% menor)`);
        } else {
          toast.success(`✓ ${compressedFiles.length} imagem(ns) adicionada(s)`);
        }
      } else {
        toast.dismiss(toastId);
        toast.error("Nenhuma imagem foi processada com sucesso");
      }
    } catch (error) {
      toast.dismiss(toastId);
      console.error('Erro geral no processamento de imagens:', error);
      toast.error("Erro ao processar imagens. Tente novamente.");
    } finally {
      setIsCompressing(false);
    }

    e.target.value = "";
  };

  const removeNewImage = (index: number) => {
    setImageFiles((prev) => prev.filter((_, i) => i !== index));
    setImagePreviews((prev) => prev.filter((_, i) => i !== index));
  };

  const removeExistingImage = async (imageId: string) => {
    const { error } = await supabase.from("product_images").delete().eq("id", imageId);
    if (error) {
      toast.error("Erro ao remover imagem");
    } else {
      setExistingImages((prev) => prev.filter((img) => img.id !== imageId));
      toast.success("Imagem removida");
    }
  };

  const moveNewImage = (index: number, direction: "up" | "down") => {
    const newIndex = direction === "up" ? index - 1 : index + 1;
    if (newIndex < 0 || newIndex >= imageFiles.length) return;

    const newFiles = [...imageFiles];
    const newPreviews = [...imagePreviews];
    
    [newFiles[index], newFiles[newIndex]] = [newFiles[newIndex], newFiles[index]];
    [newPreviews[index], newPreviews[newIndex]] = [newPreviews[newIndex], newPreviews[index]];
    
    setImageFiles(newFiles);
    setImagePreviews(newPreviews);
  };

  const moveExistingImage = async (index: number, direction: "up" | "down") => {
    const newIndex = direction === "up" ? index - 1 : index + 1;
    if (newIndex < 0 || newIndex >= existingImages.length) return;

    const newImages = [...existingImages];
    [newImages[index], newImages[newIndex]] = [newImages[newIndex], newImages[index]];
    
    // Update order_position in database
    const updates = newImages.map((img, idx) => 
      supabase.from("product_images").update({ order_position: idx }).eq("id", img.id)
    );
    
    await Promise.all(updates);
    setExistingImages(newImages);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setValidationErrors([]);
    
    const formData = new FormData(e.currentTarget);
    const errors: string[] = [];
    
    // Manual validation for required fields
    const name = formData.get("name") as string;
    const currentPrice = formData.get("current_price") as string;
    
    if (!name || name.trim() === "") {
      errors.push("Nome do produto é obrigatório");
    }
    
    if (!currentPrice || isNaN(parseFloat(currentPrice)) || parseFloat(currentPrice) <= 0) {
      errors.push("Preço é obrigatório e deve ser maior que zero");
    }
    
    if (discountActive) {
      const originalPrice = formData.get("original_price") as string;
      if (!originalPrice || isNaN(parseFloat(originalPrice)) || parseFloat(originalPrice) <= 0) {
        errors.push("Preço original é obrigatório quando promoção está ativa");
      } else if (parseFloat(originalPrice) <= parseFloat(currentPrice)) {
        errors.push("Preço original deve ser maior que o preço com desconto");
      }
    }
    
    // Validation: If has variants but no variants generated
    if (hasVariants && variants.length === 0) {
      errors.push("Você habilitou variações mas não gerou nenhuma. Vá para a aba 'Variações'");
    }
    
    if (errors.length > 0) {
      setValidationErrors(errors);
      toast.error(errors[0]);
      return;
    }
    
    setIsLoading(true);

    try {
      const categoryId = formData.get("category_id") as string;
      const productData = {
        store_id: storeId!,
        name: name.trim(),
        description: (formData.get("description") as string) || "",
        current_price: parseFloat(currentPrice),
        original_price: discountActive && formData.get("original_price") ? parseFloat(formData.get("original_price") as string) : null,
        stock_quantity: trackStock && formData.get("stock_quantity") ? parseInt(formData.get("stock_quantity") as string) : null,
        cost_price: formData.get("cost_price") ? parseFloat(formData.get("cost_price") as string) : null,
        discount_active: discountActive,
        category_id: categoryId || null,
        gender: (store as any)?.enable_gender_filter ? (formData.get("gender") as "unisex" | "male" | "female") : "unisex",
        payment_conditions: formData.get("payment_conditions") as string,
        is_active: formData.get("is_active") === "on",
        is_featured: formData.get("is_featured") === "on",
        minimum_order_quantity: minimumQuantityEnabled && formData.get("minimum_order_quantity") ? parseInt(formData.get("minimum_order_quantity") as string) : 1,
        has_variants: hasVariants,
        variant_attribute_types: hasVariants ? attributeTypes as any : [],
      };

      let savedProductId = productId;
      
      if (productId) {
        const { error } = await supabase.from("products").update(productData).eq("id", productId);
        if (error) throw error;
      } else {
        const { data, error } = await supabase.from("products").insert([productData]).select().single();
        if (error) throw error;
        savedProductId = data.id;
      }

      // Upload new images - Use storeId as first folder to match RLS policy
      if (imageFiles.length > 0 && savedProductId && storeId) {
        const startPosition = existingImages.length;
        
        for (let i = 0; i < imageFiles.length; i++) {
          const file = imageFiles[i];
          const fileExt = file.name.split('.').pop() || 'webp';
          // CRITICAL: Path must start with storeId to pass RLS policy check
          const fileName = `${storeId}/${savedProductId}-${Date.now()}-${i}.${fileExt}`;
          
          const { error: uploadError } = await supabase.storage
            .from('product-images')
            .upload(fileName, file, {
              cacheControl: '3600',
              upsert: false
            });

          if (uploadError) {
            console.error('Erro no upload:', uploadError);
            throw new Error(`Erro ao fazer upload da imagem ${i + 1}: ${uploadError.message}`);
          }

          const { data: { publicUrl } } = supabase.storage
            .from('product-images')
            .getPublicUrl(fileName);

          const { error: insertError } = await supabase
            .from('product_images')
            .insert({
              product_id: savedProductId,
              image_url: publicUrl,
              order_position: startPosition + i
            });

          if (insertError) {
            console.error('Erro ao salvar referência da imagem:', insertError);
            throw new Error(`Erro ao salvar imagem ${i + 1}: ${insertError.message}`);
          }
        }
      }

      // Save product variants if enabled
      if (hasVariants && savedProductId && variants.length > 0) {
        // Delete existing variants to avoid duplicates
        const { error: deleteError } = await supabase
          .from("product_variants")
          .delete()
          .eq("product_id", savedProductId);

        if (deleteError) throw deleteError;

        // Insert new variants
        const variantsToInsert = variants.map((variant, index) => ({
          product_id: savedProductId,
          sku: variant.sku,
          variant_name: variant.variant_name,
          attributes: variant.attributes,
          stock_quantity: variant.track_stock ? (variant.stock_quantity || 0) : null,
          price_adjustment: variant.price_adjustment || 0,
          image_url: variant.image_url || null,
          is_active: variant.is_active !== false,
          order_position: index,
        }));

        // Validate unique SKUs
        const skus = variantsToInsert.map(v => v.sku);
        const duplicateSkus = skus.filter((s, i) => skus.indexOf(s) !== i);
        if (duplicateSkus.length > 0) {
          throw new Error(`SKUs duplicados encontrados: ${duplicateSkus.join(', ')}. Por favor, gere novas variações.`);
        }

        // Validate unique variant names
        const names = variantsToInsert.map(v => v.variant_name);
        const duplicateNames = names.filter((n, i) => names.indexOf(n) !== i);
        if (duplicateNames.length > 0) {
          throw new Error(`Nomes de variação duplicados: ${duplicateNames.join(', ')}. Por favor, edite os nomes para torná-los únicos.`);
        }

        const { error: variantsError } = await supabase
          .from("product_variants")
          .insert(variantsToInsert);

        if (variantsError) {
          // Check for constraint violations
          if (variantsError.message.includes('duplicate key value')) {
            if (variantsError.message.includes('product_variants_sku_key')) {
              throw new Error('SKU duplicado detectado. Por favor, gere novas variações.');
            }
            if (variantsError.message.includes('product_variants_product_id_variant_name_key')) {
              throw new Error('Nome de variação duplicado. Por favor, edite os nomes para torná-los únicos.');
            }
            throw new Error('Variação duplicada detectada. Por favor, verifique SKUs e nomes.');
          }
          throw variantsError;
        }
      }

      toast.success(productId ? "Produto atualizado" : "Produto criado");
      onSuccess();
      onOpenChange(false);
      setImageFiles([]);
      setImagePreviews([]);
    } catch (error: any) {
      console.error('Erro ao salvar produto:', error);
      const errorMessage = error?.message || "Erro ao salvar produto";
      toast.error(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>
            {productId ? "Editar Produto" : duplicateData ? "Duplicar Produto" : "Novo Produto"}
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="flex-1 flex flex-col min-h-0">
          {/* Validation errors display */}
          {validationErrors.length > 0 && (
            <Alert variant="destructive" className="mb-4">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                <ul className="list-disc pl-4">
                  {validationErrors.map((error, i) => (
                    <li key={i}>{error}</li>
                  ))}
                </ul>
              </AlertDescription>
            </Alert>
          )}
          
          <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col min-h-0">
            <TabsList className="grid w-full grid-cols-3 shrink-0">
              <TabsTrigger value="basic">Informações Básicas</TabsTrigger>
              <TabsTrigger value="variants" className="relative">
                Variações
                {hasVariants && variants.length === 0 && attributeTypes.length > 0 && (
                  <span className="absolute -top-1 -right-1 h-2 w-2 bg-yellow-500 rounded-full" />
                )}
              </TabsTrigger>
              <TabsTrigger value="images">Imagens</TabsTrigger>
            </TabsList>

            <TabsContent value="basic" forceMount className="flex-1 mt-4 min-h-0 overflow-hidden data-[state=inactive]:hidden">
              <ScrollArea className="h-full max-h-full pr-4">
                <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Nome do Produto *</Label>
            <Input id="name" name="name" defaultValue={duplicateData?.name || product?.name} />
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Descrição</Label>
            <Textarea id="description" name="description" defaultValue={duplicateData?.description || product?.description || ""} rows={4} />
          </div>

          <div className="space-y-4 border rounded-lg p-4">
            <div className="flex items-center justify-between">
              <div>
                <Label htmlFor="discount_active">Produto em Promoção</Label>
                <p className="text-xs text-muted-foreground">
                  Ative para exibir desconto na vitrine
                </p>
              </div>
              <Switch 
                id="discount_active" 
                checked={discountActive} 
                onCheckedChange={setDiscountActive}
              />
            </div>
            
            {discountActive ? (
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="original_price">Preço Original *</Label>
                  <Input
                    id="original_price"
                    name="original_price"
                    type="number"
                    step="0.01"
                    min="0.01"
                    defaultValue={duplicateData?.original_price || product?.original_price || ""}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="current_price">Preço com Desconto *</Label>
                  <Input
                    id="current_price"
                    name="current_price"
                    type="number"
                    step="0.01"
                    min="0.01"
                    defaultValue={duplicateData?.current_price || product?.current_price}
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                <Label htmlFor="current_price">Preço *</Label>
                <Input
                  id="current_price"
                  name="current_price"
                  type="number"
                  step="0.01"
                  min="0.01"
                  defaultValue={duplicateData?.current_price || product?.current_price}
                />
              </div>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="cost_price">Preço de Custo (Opcional)</Label>
            <Input
              id="cost_price"
              name="cost_price"
              type="number"
              step="0.01"
              defaultValue={duplicateData?.cost_price || (product as any)?.cost_price || ""}
              placeholder="Ex: 50.00"
            />
            <p className="text-xs text-muted-foreground">
              Usado para calcular margem de lucro nos relatórios
            </p>
          </div>

          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Switch 
                id="track_stock" 
                checked={trackStock} 
                onCheckedChange={setTrackStock}
              />
              <Label htmlFor="track_stock">Controlar estoque</Label>
            </div>
            
            {trackStock && (
              <div className="space-y-2">
                <Label htmlFor="stock_quantity">Quantidade em Estoque</Label>
                <Input
                  id="stock_quantity"
                  name="stock_quantity"
                  type="number"
                  defaultValue={product?.stock_quantity || ""}
                />
              </div>
            )}
          </div>

          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Switch 
                id="minimum_quantity_enabled" 
                checked={minimumQuantityEnabled} 
                onCheckedChange={setMinimumQuantityEnabled}
              />
              <Label htmlFor="minimum_quantity_enabled">Definir quantidade mínima por pedido</Label>
            </div>
            
            {minimumQuantityEnabled && (
              <div className="space-y-2">
                <Label htmlFor="minimum_order_quantity">Quantidade Mínima</Label>
                <Input
                  id="minimum_order_quantity"
                  name="minimum_order_quantity"
                  type="number"
                  min="1"
                  defaultValue={duplicateData?.minimum_order_quantity || (product as any)?.minimum_order_quantity || 1}
                  placeholder="1"
                />
                <p className="text-xs text-muted-foreground">
                  Defina a quantidade mínima que pode ser pedida deste produto
                </p>
              </div>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="category_id">Categoria</Label>
            <Select name="category_id" defaultValue={duplicateData?.category_id || product?.category_id || ""}>
              <SelectTrigger>
                <SelectValue placeholder="Selecione" />
              </SelectTrigger>
              <SelectContent>
                {categories?.map((cat) => (
                  <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {(store as any)?.enable_gender_filter && (
            <div className="space-y-2">
              <Label htmlFor="gender">Gênero</Label>
              <Select name="gender" defaultValue={duplicateData?.gender || product?.gender || "unisex"}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="unisex">Unissex</SelectItem>
                  <SelectItem value="male">Masculino</SelectItem>
                  <SelectItem value="female">Feminino</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="payment_conditions">Condições de Pagamento</Label>
            <Input
              id="payment_conditions"
              name="payment_conditions"
              defaultValue={duplicateData?.payment_conditions || product?.payment_conditions || ""}
              placeholder="Ex: 3x sem juros"
            />
          </div>

          <div className="flex items-center gap-4 pt-4 border-t">
            <div className="flex items-center gap-2">
              <Switch id="is_active" name="is_active" defaultChecked={duplicateData ? false : (product?.is_active ?? true)} />
              <Label htmlFor="is_active">Produto Ativo</Label>
            </div>
            <div className="flex items-center gap-2">
              <Switch id="is_featured" name="is_featured" defaultChecked={duplicateData ? false : (product?.is_featured ?? false)} />
              <Label htmlFor="is_featured">Produto em Destaque</Label>
            </div>
          </div>
                </div>
              </ScrollArea>
            </TabsContent>

            <TabsContent value="variants" forceMount className="flex-1 mt-4 min-h-0 overflow-hidden data-[state=inactive]:hidden">
              <ScrollArea className="h-full max-h-full pr-4">
                {/* Validation Alert */}
                {hasVariants && variants.length === 0 && attributeTypes.length > 0 && (
                  <Alert className="mb-4 border-yellow-500 bg-yellow-50 dark:bg-yellow-950/20">
                    <AlertCircle className="h-4 w-4 text-yellow-600" />
                    <AlertDescription className="text-yellow-800 dark:text-yellow-200">
                      <strong>Atenção!</strong> As variações serão geradas automaticamente quando você adicionar tipos de atributos.
                      Você não poderá salvar o produto sem gerar as variações.
                    </AlertDescription>
                  </Alert>
                )}
                
                {/* Success Badge */}
                {hasVariants && variants.length > 0 && (
                  <div className="mb-4 flex items-center gap-2">
                    <Badge variant="default" className="gap-1">
                      <CheckCircle2 className="h-3 w-3" />
                      {variants.length} {variants.length === 1 ? 'variação pronta' : 'variações prontas'} para salvar
                    </Badge>
                  </div>
                )}

                <ProductVariantsManager
                enabled={hasVariants}
                onEnabledChange={setHasVariants}
                attributeTypes={attributeTypes}
                onAttributeTypesChange={setAttributeTypes}
                variants={variants}
                onVariantsChange={setVariants}
                trackStock={trackStock}
              />
              </ScrollArea>
            </TabsContent>

            <TabsContent value="images" forceMount className="flex-1 mt-4 min-h-0 overflow-hidden data-[state=inactive]:hidden">
              <ScrollArea className="h-full max-h-full pr-4">
                <div className="space-y-4">
          <div className="space-y-2">
            <Label>Imagens do Produto</Label>
            <p className="text-xs text-muted-foreground">Recomendado: 800x800px ou 1000x1000px</p>
            
            {existingImages.length > 0 && (
              <div className="grid grid-cols-3 gap-2 mb-2">
                {existingImages.map((img, index) => (
                  <div key={img.id} className="relative group">
                    <img src={img.image_url} alt="" className="w-full h-24 object-cover rounded border" />
                    {index === 0 && (
                      <div className="absolute top-1 left-1 bg-yellow-500 text-white p-1 rounded text-xs flex items-center gap-1">
                        <Star className="h-3 w-3" /> Principal
                      </div>
                    )}
                    <div className="absolute top-1 right-1 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      {index > 0 && (
                        <Button
                          type="button"
                          size="icon"
                          variant="secondary"
                          className="h-6 w-6"
                          onClick={() => moveExistingImage(index, "up")}
                        >
                          <ChevronUp className="h-3 w-3" />
                        </Button>
                      )}
                      {index < existingImages.length - 1 && (
                        <Button
                          type="button"
                          size="icon"
                          variant="secondary"
                          className="h-6 w-6"
                          onClick={() => moveExistingImage(index, "down")}
                        >
                          <ChevronDown className="h-3 w-3" />
                        </Button>
                      )}
                      <Button
                        type="button"
                        size="icon"
                        variant="destructive"
                        className="h-6 w-6"
                        onClick={() => removeExistingImage(img.id)}
                      >
                        <X className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {imagePreviews.length > 0 && (
              <div className="grid grid-cols-3 gap-2 mb-2">
                {imagePreviews.map((preview, index) => (
                  <div key={index} className="relative group">
                    <img src={preview} alt="" className="w-full h-24 object-cover rounded border" />
                    {existingImages.length === 0 && index === 0 && (
                      <div className="absolute top-1 left-1 bg-yellow-500 text-white p-1 rounded text-xs flex items-center gap-1">
                        <Star className="h-3 w-3" /> Principal
                      </div>
                    )}
                    <div className="absolute top-1 right-1 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      {index > 0 && (
                        <Button
                          type="button"
                          size="icon"
                          variant="secondary"
                          className="h-6 w-6"
                          onClick={() => moveNewImage(index, "up")}
                        >
                          <ChevronUp className="h-3 w-3" />
                        </Button>
                      )}
                      {index < imagePreviews.length - 1 && (
                        <Button
                          type="button"
                          size="icon"
                          variant="secondary"
                          className="h-6 w-6"
                          onClick={() => moveNewImage(index, "down")}
                        >
                          <ChevronDown className="h-3 w-3" />
                        </Button>
                      )}
                      <Button
                        type="button"
                        size="icon"
                        variant="destructive"
                        className="h-6 w-6"
                        onClick={() => removeNewImage(index)}
                      >
                        <X className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="flex items-center gap-2">
              <Input
                id="product_images"
                type="file"
                accept="image/jpeg,image/jpg,image/png,image/webp"
                multiple
                onChange={handleImageChange}
                className="hidden"
              />
              <Label
                htmlFor="product_images"
                className="flex items-center gap-2 cursor-pointer border border-dashed rounded p-4 w-full justify-center hover:bg-muted/50 transition-colors"
              >
                <Upload className="h-4 w-4" />
                Adicionar Imagens
              </Label>
            </div>
            <p className="text-xs text-muted-foreground">
              Tamanho máximo: 5MB por imagem | Formatos: JPG, PNG, WEBP
            </p>
          </div>
                </div>
              </ScrollArea>
            </TabsContent>
          </Tabs>

          <div className="flex justify-end gap-2 pt-4 border-t mt-4">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading ? "Salvando..." : "Salvar"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};