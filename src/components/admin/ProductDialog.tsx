import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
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
import { AIDescriptionBriefing, BriefingData } from "./AIDescriptionBriefing";
import { NewProductVariantsManager } from "./NewProductVariantsManager";
import { VariantTypeConfig } from "./VariantTypeCard";
import { SkuSettings } from "@/lib/skuGenerator";
import { ProductCategorySelector } from "./ProductCategorySelector";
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
  const [variantSettings, setVariantSettings] = useState<VariantTypeConfig[]>([]);
  const [skuSettings, setSkuSettings] = useState<SkuSettings>({
    enable_sku: false,
    sku_prefix: '',
    skus_per_combination: {},
  });
  const [selectedCategories, setSelectedCategories] = useState<{ id: string; isPrimary: boolean }[]>([]);
  const [showOnMarketplace, setShowOnMarketplace] = useState(true);
  const [hasFreeShipping, setHasFreeShipping] = useState(false);
  const [isGeneratingDescription, setIsGeneratingDescription] = useState(false);

  const { data: product } = useQuery({
    queryKey: ["product", productId],
    enabled: !!productId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select("*, product_images(*)")
        .eq("id", productId!)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  // Fetch product category relations when editing
  const { data: existingCategoryRelations } = useQuery({
    queryKey: ["product-category-relations", productId],
    enabled: !!productId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("product_category_relations")
        .select("*")
        .eq("product_id", productId!);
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
        .maybeSingle();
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
      setVariantSettings([]);
      setSkuSettings({
        enable_sku: false,
        sku_prefix: '',
        skus_per_combination: {},
      });
      setSelectedCategories([]);
      setShowOnMarketplace(true);
      setHasFreeShipping(false);
    }
  }, [open]);

  // Load duplicate data when provided
  useEffect(() => {
    if (duplicateData && !productId) {
      setDiscountActive(duplicateData.discount_active);
      setMinimumQuantityEnabled(duplicateData.minimum_order_quantity > 1);
      setHasVariants(duplicateData.has_variants);
      // Convert old variant_attribute_types to new variantSettings format
      if (duplicateData.variant_attribute_types && Array.isArray(duplicateData.variant_attribute_types)) {
        const converted = duplicateData.variant_attribute_types.map((attr: any) => ({
          id: crypto.randomUUID(),
          name: attr.name,
          values: attr.values || [],
          is_required: true,
          allow_multiple: false,
          is_addon: false,
          price_type: "fixed" as const,
          prices_per_value: (attr.values || []).reduce((acc: any, v: string) => ({ ...acc, [v]: 0 }), {}),
          track_stock: false,
          stock_per_value: {},
          low_stock_threshold: 5,
        }));
        setVariantSettings(converted);
      }
      setTrackStock(false);
    }
  }, [duplicateData, productId]);

  // Load existing product data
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
    if ((product as any)?.show_on_marketplace !== undefined) {
      setShowOnMarketplace((product as any).show_on_marketplace);
    }
    if ((product as any)?.has_free_shipping !== undefined) {
      setHasFreeShipping((product as any).has_free_shipping);
    }
    if ((product as any)?.has_variants) {
      setHasVariants(true);
      // Load variant_settings (new format) or convert from old format
      const settings = (product as any).variant_settings;
      if (settings && Array.isArray(settings) && settings.length > 0) {
        setVariantSettings(settings as VariantTypeConfig[]);
      } else if ((product as any).variant_attribute_types && Array.isArray((product as any).variant_attribute_types)) {
        // Convert old format to new
        const converted = (product as any).variant_attribute_types.map((attr: any) => ({
          id: crypto.randomUUID(),
          name: attr.name,
          values: attr.values || [],
          is_required: true,
          allow_multiple: false,
          is_addon: false,
          price_type: "fixed" as const,
          prices_per_value: (attr.values || []).reduce((acc: any, v: string) => ({ ...acc, [v]: 0 }), {}),
          track_stock: false,
          stock_per_value: {},
          low_stock_threshold: 5,
        }));
        setVariantSettings(converted);
      }
      
      // Load SKU settings from variant_settings
      const skuData = (product as any).sku_settings;
      if (skuData && typeof skuData === 'object') {
        setSkuSettings({
          enable_sku: skuData.enable_sku || false,
          sku_prefix: skuData.sku_prefix || '',
          skus_per_combination: skuData.skus_per_combination || {},
        });
      }
    }
  }, [product]);

  // Load existing category relations
  useEffect(() => {
    if (existingCategoryRelations && existingCategoryRelations.length > 0) {
      setSelectedCategories(
        existingCategoryRelations.map((rel) => ({
          id: rel.category_id,
          isPrimary: rel.is_primary || false,
        }))
      );
    } else if (product?.category_id) {
      // Fallback to old category_id field
      setSelectedCategories([{ id: product.category_id, isPrimary: true }]);
    }
  }, [existingCategoryRelations, product?.category_id]);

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

  // Set an existing image as primary (move to first position)
  const setExistingImageAsPrimary = async (index: number) => {
    if (index === 0) return; // Already primary
    
    const newImages = [...existingImages];
    const [selected] = newImages.splice(index, 1);
    newImages.unshift(selected);
    
    // Update order_position for all images
    const updates = newImages.map((img, idx) => 
      supabase.from("product_images").update({ order_position: idx }).eq("id", img.id)
    );
    
    await Promise.all(updates);
    setExistingImages(newImages);
    toast.success("Imagem definida como principal");
  };

  // Set a new image as primary (move to first position in preview)
  const setNewImageAsPrimary = (index: number) => {
    if (index === 0) return; // Already primary
    
    const newFiles = [...imageFiles];
    const newPreviews = [...imagePreviews];
    
    const [selectedFile] = newFiles.splice(index, 1);
    const [selectedPreview] = newPreviews.splice(index, 1);
    
    newFiles.unshift(selectedFile);
    newPreviews.unshift(selectedPreview);
    
    setImageFiles(newFiles);
    setImagePreviews(newPreviews);
    toast.success("Imagem definida como principal");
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
    
    // Validation: If has variants but no options defined
    if (hasVariants) {
      const requiredWithoutValues = variantSettings.filter(v => v.is_required && v.values.length === 0);
      if (requiredWithoutValues.length > 0) {
        errors.push(`Variações obrigatórias precisam ter pelo menos uma opção: ${requiredWithoutValues.map(v => v.name).join(', ')}`);
      }
    }
    
    if (errors.length > 0) {
      setValidationErrors(errors);
      toast.error(errors[0]);
      return;
    }
    
    setIsLoading(true);

    try {
      const primaryCategory = selectedCategories.find(c => c.isPrimary);
      const productData = {
        store_id: storeId!,
        name: name.trim(),
        description: (formData.get("description") as string) || "",
        current_price: parseFloat(currentPrice),
        original_price: discountActive && formData.get("original_price") ? parseFloat(formData.get("original_price") as string) : null,
        stock_quantity: trackStock && formData.get("stock_quantity") ? parseInt(formData.get("stock_quantity") as string) : null,
        cost_price: formData.get("cost_price") ? parseFloat(formData.get("cost_price") as string) : null,
        discount_active: discountActive,
        category_id: primaryCategory?.id || null, // Keep for backward compatibility
        gender: (store as any)?.enable_gender_filter ? (formData.get("gender") as "unisex" | "male" | "female") : "unisex",
        payment_conditions: formData.get("payment_conditions") as string,
        is_active: formData.get("is_active") === "on",
        is_featured: formData.get("is_featured") === "on",
        minimum_order_quantity: minimumQuantityEnabled && formData.get("minimum_order_quantity") ? parseInt(formData.get("minimum_order_quantity") as string) : 1,
        has_variants: hasVariants,
        variant_settings: hasVariants ? variantSettings as any : [],
        variant_attribute_types: hasVariants ? variantSettings.map(v => ({ name: v.name, values: v.values })) as any : [], // Keep for backward compatibility
        sku_settings: hasVariants && skuSettings.enable_sku ? skuSettings as any : null,
        show_on_marketplace: showOnMarketplace,
        has_free_shipping: hasFreeShipping,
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

      // Save category relations
      if (savedProductId && selectedCategories.length > 0) {
        // Delete existing relations
        await supabase
          .from("product_category_relations")
          .delete()
          .eq("product_id", savedProductId);

        // Insert new relations
        const categoryRelations = selectedCategories.map(cat => ({
          product_id: savedProductId,
          category_id: cat.id,
          is_primary: cat.isPrimary,
        }));

        const { error: relError } = await supabase
          .from("product_category_relations")
          .insert(categoryRelations);

        if (relError) {
          console.error("Erro ao salvar categorias:", relError);
          // Don't throw - product was saved successfully
        }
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

      // Sync variant settings to product_variants table
      if (savedProductId && hasVariants && variantSettings.length > 0) {
        await syncVariantsToTable(savedProductId, variantSettings);
      } else if (savedProductId && !hasVariants) {
        // Remove all variants if variants are disabled
        await supabase.from("product_variants").delete().eq("product_id", savedProductId);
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

  // Function to sync variant_settings to product_variants table
  const syncVariantsToTable = async (productId: string, settings: VariantTypeConfig[]) => {
    // Filter only regular variants (not addons) with stock tracking
    const regularSettings = settings.filter(s => !s.is_addon && s.track_stock);
    
    if (regularSettings.length === 0) {
      // No variants with stock tracking - delete existing
      await supabase.from("product_variants").delete().eq("product_id", productId);
      return;
    }
    
    // Generate all variant combinations
    const combinations = generateVariantCombinations(regularSettings);
    
    // Fetch existing variants to preserve IDs
    const { data: existing } = await supabase
      .from("product_variants")
      .select("id, variant_name, attributes")
      .eq("product_id", productId);
    
    // For each combination, upsert
    for (const combo of combinations) {
      const existingVariant = existing?.find(e => e.variant_name === combo.name);
      
      const variantData = {
        product_id: productId,
        variant_name: combo.name,
        attributes: combo.attributes as any,
        stock_quantity: combo.stockQuantity,
        low_stock_threshold: combo.lowStockThreshold,
        price_adjustment: combo.priceAdjustment,
        is_active: combo.stockQuantity === null || combo.stockQuantity > 0,
      };
      
      if (existingVariant) {
        await supabase.from("product_variants")
          .update(variantData)
          .eq("id", existingVariant.id);
      } else {
        await supabase.from("product_variants").insert(variantData);
      }
    }
    
    // Remove variants that no longer exist
    const currentNames = combinations.map(c => c.name);
    const toDelete = existing?.filter(e => !currentNames.includes(e.variant_name)) || [];
    for (const v of toDelete) {
      await supabase.from("product_variants").delete().eq("id", v.id);
    }
  };

  // Generate all variant combinations for syncing to table
  const generateVariantCombinations = (settings: VariantTypeConfig[]): {
    name: string;
    attributes: Record<string, string>;
    stockQuantity: number | null;
    lowStockThreshold: number;
    priceAdjustment: number;
  }[] => {
    if (settings.length === 0) return [];
    
    // If only 1 variant type (e.g., Size)
    if (settings.length === 1) {
      const setting = settings[0];
      return setting.values.map(value => ({
        name: value,
        attributes: { [setting.name]: value },
        stockQuantity: setting.track_stock ? (setting.stock_per_value?.[value] ?? null) : null,
        lowStockThreshold: setting.low_stock_threshold || 5,
        priceAdjustment: setting.prices_per_value?.[value] || 0,
      }));
    }
    
    // Multiple variant types: generate cartesian product (P/Azul, P/Vermelho, M/Azul, etc.)
    // IMPORTANT: For combinations, calculate stock as SUM of each dimension's stock
    // since the combination is additive (e.g., "P/Azul" needs independent stock tracking)
    const result: {
      name: string;
      attributes: Record<string, string>;
      stockQuantity: number | null;
      lowStockThreshold: number;
      priceAdjustment: number;
    }[] = [];
    
    const generateCombos = (
      index: number, 
      current: {
        attributes: Record<string, string>;
        stockQuantities: (number | null)[];
        lowStockThreshold: number;
        priceAdjustment: number;
      }
    ) => {
      if (index === settings.length) {
        const name = Object.values(current.attributes).join(" / ");
        
        // Calculate combined stock: if ALL dimensions track stock, sum them
        // If ANY dimension doesn't track stock, result is null (unlimited)
        let combinedStock: number | null = null;
        const trackedStocks = current.stockQuantities.filter(s => s !== null) as number[];
        
        if (trackedStocks.length > 0 && trackedStocks.length === current.stockQuantities.length) {
          // All dimensions track stock - use the minimum (most restrictive)
          combinedStock = Math.min(...trackedStocks);
        } else if (trackedStocks.length > 0) {
          // Some dimensions track stock - use the minimum of those
          combinedStock = Math.min(...trackedStocks);
        }
        
        result.push({
          name,
          attributes: { ...current.attributes },
          stockQuantity: combinedStock,
          lowStockThreshold: current.lowStockThreshold,
          priceAdjustment: current.priceAdjustment,
        });
        return;
      }
      
      const setting = settings[index];
      for (const value of setting.values) {
        const stock = setting.track_stock ? (setting.stock_per_value?.[value] ?? null) : null;
        const price = setting.prices_per_value?.[value] || 0;
        
        generateCombos(index + 1, {
          attributes: { ...current.attributes, [setting.name]: value },
          stockQuantities: [...current.stockQuantities, stock],
          lowStockThreshold: Math.max(current.lowStockThreshold || 0, setting.low_stock_threshold || 5),
          priceAdjustment: current.priceAdjustment + price,
        });
      }
    };
    
    generateCombos(0, { attributes: {}, stockQuantities: [], lowStockThreshold: 5, priceAdjustment: 0 });
    return result;
  };

  const hasRequiredWithoutValues = variantSettings.some(v => v.is_required && v.values.length === 0);
  const totalVariantOptions = variantSettings.reduce((acc, v) => acc + v.values.length, 0);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>
            {productId ? "Editar Produto" : duplicateData ? "Duplicar Produto" : "Novo Produto"}
          </DialogTitle>
          <DialogDescription className="sr-only">
            Formulário para gerenciar produto
          </DialogDescription>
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
                {hasVariants && hasRequiredWithoutValues && (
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
            <AIDescriptionBriefing
              type="product"
              isGenerating={isGeneratingDescription}
              onGenerate={async (briefing: BriefingData) => {
                const form = document.querySelector('form') as HTMLFormElement | null;
                const nameInput = form?.querySelector('#name') as HTMLInputElement | null;
                const productName = nameInput?.value?.trim();
                if (!productName) {
                  toast.error("Digite o nome do produto primeiro");
                  return;
                }
                setIsGeneratingDescription(true);
                try {
                  const { data, error } = await supabase.functions.invoke('generate-description', {
                    body: { 
                      type: 'product', 
                      name: productName,
                      briefing: briefing.differentials || undefined,
                      target_audience: briefing.target_audience || undefined,
                      tone: briefing.tone || undefined,
                    }
                  });
                  if (error) throw error;
                  if (data?.description) {
                    const textarea = form?.querySelector('#description') as HTMLTextAreaElement | null;
                    if (textarea) {
                      const nativeInputValueSetter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value')?.set;
                      nativeInputValueSetter?.call(textarea, data.description);
                      textarea.dispatchEvent(new Event('input', { bubbles: true }));
                    }
                    toast.success("Descrição gerada com IA!");
                  }
                } catch (err: any) {
                  toast.error(err?.message || "Erro ao gerar descrição");
                } finally {
                  setIsGeneratingDescription(false);
                }
              }}
            />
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

          {/* Marketplace Visibility - Only show when discount is active */}
          {discountActive && (
            <div className="flex items-center justify-between p-3 bg-blue-50/50 dark:bg-blue-950/20 rounded-lg border border-blue-100 dark:border-blue-900">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <Label htmlFor="show_on_marketplace" className="text-sm font-medium">
                    Exibir no Marketplace
                  </Label>
                  <Badge variant="outline" className="text-xs bg-blue-50 border-blue-200 text-blue-700 dark:bg-blue-950/30 dark:border-blue-800 dark:text-blue-400">
                    Vitrine Digital
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground">
                  Disponibilizar este produto em promoção para clientes do marketplace
                </p>
              </div>
              <Switch
                id="show_on_marketplace"
                checked={showOnMarketplace}
                onCheckedChange={setShowOnMarketplace}
              />
            </div>
          )}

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

          {/* New Category Selector */}
          {storeId && (
            <ProductCategorySelector
              storeId={storeId}
              selectedCategories={selectedCategories}
              onCategoriesChange={setSelectedCategories}
            />
          )}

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

          <div className="flex flex-col gap-3 pt-6 pb-4 mt-4 border-t">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <Switch id="is_active" name="is_active" defaultChecked={duplicateData ? false : (product?.is_active ?? true)} />
                <Label htmlFor="is_active">Produto Ativo</Label>
              </div>
              <div className="flex items-center gap-2">
                <Switch id="is_featured" name="is_featured" defaultChecked={duplicateData ? false : (product?.is_featured ?? false)} />
                <Label htmlFor="is_featured">Produto em Destaque</Label>
              </div>
            </div>
            <div className="flex items-center gap-2 p-3 bg-muted/50 rounded-lg">
              <Switch 
                id="show_on_marketplace" 
                checked={showOnMarketplace}
                onCheckedChange={setShowOnMarketplace}
              />
              <div className="flex-1">
                <Label htmlFor="show_on_marketplace" className="font-medium">Exibir no Marketplace</Label>
                <p className="text-xs text-muted-foreground">
                  Quando ativo, este produto aparece automaticamente na sua página do marketplace
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 p-3 bg-green-50/50 dark:bg-green-950/20 rounded-lg border border-green-100 dark:border-green-900">
              <Switch 
                id="has_free_shipping" 
                checked={hasFreeShipping}
                onCheckedChange={setHasFreeShipping}
              />
              <div className="flex-1">
                <Label htmlFor="has_free_shipping" className="font-medium text-green-700 dark:text-green-400">Frete Grátis neste Produto</Label>
                <p className="text-xs text-muted-foreground">
                  Ative para oferecer frete grátis exclusivo para este produto
                </p>
              </div>
            </div>
          </div>
                </div>
              </ScrollArea>
            </TabsContent>

            <TabsContent value="variants" forceMount className="flex-1 mt-4 min-h-0 overflow-hidden data-[state=inactive]:hidden">
              <ScrollArea className="h-full max-h-full pr-4">
                {/* Success Badge */}
                {hasVariants && totalVariantOptions > 0 && !hasRequiredWithoutValues && (
                  <div className="mb-4 flex items-center gap-2">
                    <Badge variant="default" className="gap-1">
                      <CheckCircle2 className="h-3 w-3" />
                      {totalVariantOptions} {totalVariantOptions === 1 ? 'opção configurada' : 'opções configuradas'}
                    </Badge>
                  </div>
                )}

                <NewProductVariantsManager
                  enabled={hasVariants}
                  onEnabledChange={setHasVariants}
                  variantSettings={variantSettings}
                  onVariantSettingsChange={setVariantSettings}
                  storeId={storeId}
                  productId={productId || undefined}
                  skuSettings={skuSettings}
                  onSkuSettingsChange={setSkuSettings}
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
                    {index === 0 ? (
                      <div className="absolute top-1 left-1 bg-yellow-500 text-white p-1 rounded text-xs flex items-center gap-1 shadow-md">
                        <Star className="h-3 w-3 fill-current" /> Principal
                      </div>
                    ) : (
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        className="absolute top-1 left-1 h-6 px-1.5 text-xs opacity-0 group-hover:opacity-100 transition-opacity"
                        onClick={() => setExistingImageAsPrimary(index)}
                        title="Definir como principal"
                      >
                        <Star className="h-3 w-3 mr-1" /> Principal
                      </Button>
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
                    {existingImages.length === 0 && index === 0 ? (
                      <div className="absolute top-1 left-1 bg-yellow-500 text-white p-1 rounded text-xs flex items-center gap-1 shadow-md">
                        <Star className="h-3 w-3 fill-current" /> Principal
                      </div>
                    ) : existingImages.length === 0 && index > 0 ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        className="absolute top-1 left-1 h-6 px-1.5 text-xs opacity-0 group-hover:opacity-100 transition-opacity"
                        onClick={() => setNewImageAsPrimary(index)}
                        title="Definir como principal"
                      >
                        <Star className="h-3 w-3 mr-1" /> Principal
                      </Button>
                    ) : null}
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
              Formatos aceitos: JPG, PNG, WEBP • Máx. 10MB por imagem
            </p>
          </div>
                </div>
              </ScrollArea>
            </TabsContent>
          </Tabs>

          <div className="flex justify-end gap-2 pt-4 border-t shrink-0">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isLoading || isCompressing}>
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Salvando...
                </>
              ) : (
                "Salvar"
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
