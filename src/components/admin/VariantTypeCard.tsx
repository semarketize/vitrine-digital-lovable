import { useState, useRef } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { 
  Trash2, 
  Plus, 
  X, 
  GripVertical, 
  ChevronDown,
  ChevronUp,
  Star,
  CircleDollarSign,
  Package,
  Tag,
  Image as ImageIcon,
  Upload,
  Percent
} from "lucide-react";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { compressImage, formatFileSize } from "@/lib/imageCompression";

export interface VariantTypeConfig {
  id: string;
  name: string;
  values: string[];
  is_required: boolean;
  allow_multiple: boolean;
  is_addon: boolean;
  price_type: "fixed" | "per_selection";
  prices_per_value: Record<string, number>;
  // Stock control fields
  track_stock: boolean;
  stock_per_value: Record<string, number | null>;
  low_stock_threshold: number;
  // NEW: Price mode - "adjustment" (adds to base) or "absolute" (replaces base)
  price_mode?: "adjustment" | "absolute";
  // NEW: Promotional discount per variation
  enable_promo?: boolean;
  promo_type?: "percentage" | "fixed_value";
  promo_per_value?: Record<string, number>;
  // NEW: Images per variation
  enable_images?: boolean;
  images_per_value?: Record<string, string>;
}

interface VariantTypeCardProps {
  config: VariantTypeConfig;
  onChange: (config: VariantTypeConfig) => void;
  onRemove: () => void;
  isAddon?: boolean;
  basePrice?: number; // For showing preview when using absolute price mode
  storeId?: string; // Required for image upload RLS compliance
}

export const VariantTypeCard = ({
  config,
  onChange,
  onRemove,
  isAddon = false,
  basePrice = 0,
  storeId,
}: VariantTypeCardProps) => {
  const [newValue, setNewValue] = useState("");
  const [isExpanded, setIsExpanded] = useState(true);
  const [showPrices, setShowPrices] = useState(
    isAddon || Object.values(config.prices_per_value).some((p) => p !== 0)
  );
  const [showStock, setShowStock] = useState(config.track_stock ?? false);
  const [showPromo, setShowPromo] = useState(config.enable_promo ?? false);
  const [showImages, setShowImages] = useState(config.enable_images ?? false);
  const [uploadingImage, setUploadingImage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [currentUploadValue, setCurrentUploadValue] = useState<string | null>(null);

  // Price mode - default to "adjustment" for backward compatibility
  const priceMode = config.price_mode ?? "adjustment";

  const handleAddValue = () => {
    if (!newValue.trim()) return;
    if (config.values.includes(newValue.trim())) return;

    onChange({
      ...config,
      values: [...config.values, newValue.trim()],
      prices_per_value: {
        ...config.prices_per_value,
        [newValue.trim()]: 0,
      },
      stock_per_value: {
        ...(config.stock_per_value || {}),
        [newValue.trim()]: null,
      },
      promo_per_value: {
        ...(config.promo_per_value || {}),
        [newValue.trim()]: 0,
      },
      images_per_value: {
        ...(config.images_per_value || {}),
        [newValue.trim()]: "",
      },
    });
    setNewValue("");
  };

  const handleRemoveValue = (value: string) => {
    const newPrices = { ...config.prices_per_value };
    delete newPrices[value];

    const newStock = { ...(config.stock_per_value || {}) };
    delete newStock[value];

    const newPromo = { ...(config.promo_per_value || {}) };
    delete newPromo[value];

    const newImages = { ...(config.images_per_value || {}) };
    delete newImages[value];

    onChange({
      ...config,
      values: config.values.filter((v) => v !== value),
      prices_per_value: newPrices,
      stock_per_value: newStock,
      promo_per_value: newPromo,
      images_per_value: newImages,
    });
  };

  const handlePriceChange = (value: string, price: number) => {
    onChange({
      ...config,
      prices_per_value: {
        ...config.prices_per_value,
        [value]: price,
      },
    });
  };

  const handleStockChange = (value: string, stock: number | null) => {
    onChange({
      ...config,
      stock_per_value: {
        ...(config.stock_per_value || {}),
        [value]: stock,
      },
    });
  };

  const handlePromoChange = (value: string, promoValue: number) => {
    onChange({
      ...config,
      promo_per_value: {
        ...(config.promo_per_value || {}),
        [value]: promoValue,
      },
    });
  };

  const handleToggle = (field: keyof VariantTypeConfig, value: boolean) => {
    onChange({
      ...config,
      [field]: value,
    });
  };

  const handlePriceModeChange = (mode: "adjustment" | "absolute") => {
    onChange({
      ...config,
      price_mode: mode,
    });
  };

  const handlePromoTypeChange = (type: "percentage" | "fixed_value") => {
    onChange({
      ...config,
      promo_type: type,
    });
  };

  const handleTrackStockToggle = (checked: boolean) => {
    setShowStock(checked);
    onChange({
      ...config,
      track_stock: checked,
      stock_per_value: checked 
        ? config.values.reduce((acc, v) => ({ 
            ...acc, 
            [v]: config.stock_per_value?.[v] ?? null 
          }), {})
        : {},
    });
  };

  const handleEnablePromoToggle = (checked: boolean) => {
    setShowPromo(checked);
    onChange({
      ...config,
      enable_promo: checked,
      promo_type: config.promo_type || "percentage",
      promo_per_value: checked 
        ? config.values.reduce((acc, v) => ({ 
            ...acc, 
            [v]: config.promo_per_value?.[v] ?? 0 
          }), {})
        : {},
    });
  };

  const handleEnableImagesToggle = (checked: boolean) => {
    setShowImages(checked);
    onChange({
      ...config,
      enable_images: checked,
      images_per_value: checked 
        ? config.values.reduce((acc, v) => ({ 
            ...acc, 
            [v]: config.images_per_value?.[v] ?? "" 
          }), {})
        : {},
    });
  };

  const handleLowStockThresholdChange = (threshold: number) => {
    onChange({
      ...config,
      low_stock_threshold: threshold,
    });
  };

  const handleImageUpload = async (value: string, file: File) => {
    if (!file) return;
    
    if (!storeId) {
      toast.error("ID da loja não disponível. Salve o produto primeiro.");
      return;
    }
    
    setUploadingImage(value);
    
    try {
      // Compress image before upload using variant config (800px, 0.5MB, WebP)
      const compressionResult = await compressImage(file, 'variant');
      const compressedFile = compressionResult.file;
      
      if (compressionResult.savings > 0) {
        console.log(`[VariantImage] ${formatFileSize(compressionResult.originalSize)} → ${formatFileSize(compressionResult.compressedSize)} (${compressionResult.savings}% economia)`);
      }
      
      // Use .webp extension since compressImage converts to WebP
      const fileName = `variant-${Date.now()}-${Math.random().toString(36).substring(7)}.webp`;
      // Use storeId as first folder to match RLS policy
      const filePath = `${storeId}/variants/${fileName}`;
      
      const { error: uploadError } = await supabase.storage
        .from('product-images')
        .upload(filePath, compressedFile);
      
      if (uploadError) throw uploadError;
      
      const { data: { publicUrl } } = supabase.storage
        .from('product-images')
        .getPublicUrl(filePath);
      
      onChange({
        ...config,
        images_per_value: {
          ...(config.images_per_value || {}),
          [value]: publicUrl,
        },
      });
      
      // Show compression savings in success toast
      if (compressionResult.savings > 0) {
        toast.success(`Imagem otimizada e enviada! (${compressionResult.savings}% menor)`);
      } else {
        toast.success("Imagem enviada com sucesso!");
      }
    } catch (error) {
      console.error("Erro ao enviar imagem:", error);
      toast.error("Erro ao enviar imagem");
    } finally {
      setUploadingImage(null);
      setCurrentUploadValue(null);
    }
  };

  const handleRemoveImage = (value: string) => {
    onChange({
      ...config,
      images_per_value: {
        ...(config.images_per_value || {}),
        [value]: "",
      },
    });
  };

  const triggerFileInput = (value: string) => {
    setCurrentUploadValue(value);
    fileInputRef.current?.click();
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && currentUploadValue) {
      handleImageUpload(currentUploadValue, file);
    }
    e.target.value = '';
  };

  const getIconColor = () => {
    if (isAddon) return "text-amber-600";
    if (config.is_required) return "text-blue-600";
    return "text-slate-600";
  };

  // Stock status helpers
  const getStockStatus = (value: string) => {
    if (!config.track_stock) return null;
    const stock = config.stock_per_value?.[value];
    if (stock === null || stock === undefined) return "untracked";
    if (stock <= 0) return "out";
    if (stock <= (config.low_stock_threshold || 5)) return "low";
    return "ok";
  };

  const getStockIndicator = (value: string) => {
    const status = getStockStatus(value);
    switch (status) {
      case "out": return <span title="Esgotado" className="text-red-500">🔴</span>;
      case "low": return <span title="Estoque baixo" className="text-yellow-500">🟡</span>;
      case "ok": return <span title="Estoque OK" className="text-green-500">🟢</span>;
      case "untracked": return <span title="Sem controle" className="text-gray-400">⚪</span>;
      default: return null;
    }
  };

  // Stock summary for collapsed view
  const getStockSummary = () => {
    if (!config.track_stock) return null;
    
    const out = config.values.filter(v => getStockStatus(v) === "out").length;
    const low = config.values.filter(v => getStockStatus(v) === "low").length;
    
    if (out > 0 || low > 0) {
      return (
        <div className="flex gap-1">
          {out > 0 && (
            <Badge variant="destructive" className="text-[10px] h-5">
              {out} esgotado{out > 1 ? 's' : ''}
            </Badge>
          )}
          {low > 0 && (
            <Badge variant="secondary" className="text-[10px] h-5 bg-yellow-100 text-yellow-800">
              {low} baixo{low > 1 ? 's' : ''}
            </Badge>
          )}
        </div>
      );
    }
    
    return null;
  };

  // Calculate preview price for absolute mode
  const getPreviewPrice = (value: string) => {
    const price = config.prices_per_value[value] || 0;
    if (priceMode === "absolute") {
      return price; // Show as final price
    }
    return basePrice + price; // Show base + adjustment
  };

  // Calculate discounted price
  const getDiscountedPrice = (value: string) => {
    if (!showPromo) return null;
    const promoValue = config.promo_per_value?.[value] || 0;
    if (promoValue <= 0) return null;

    const price = priceMode === "absolute" 
      ? (config.prices_per_value[value] || 0)
      : basePrice + (config.prices_per_value[value] || 0);
    
    const promoType = config.promo_type || "percentage";
    if (promoType === "percentage") {
      return price * (1 - promoValue / 100);
    }
    return Math.max(0, price - promoValue);
  };

  // Count active promos
  const activePromoCount = Object.values(config.promo_per_value || {}).filter(v => v > 0).length;

  return (
    <Card className={cn(
      "overflow-hidden transition-all duration-200",
      isAddon ? "border-amber-200 bg-amber-50/30 dark:bg-amber-950/10" : "border-slate-200"
    )}>
      {/* Hidden file input for image uploads */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleFileSelect}
      />

      <Collapsible open={isExpanded} onOpenChange={setIsExpanded}>
        {/* Header */}
        <div className="flex items-center gap-2 p-3 bg-muted/30">
          <GripVertical className="h-4 w-4 text-muted-foreground cursor-grab" />
          
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className={cn("font-semibold", getIconColor())}>
                {config.name}
              </span>
              {config.is_required && (
                <Badge variant="secondary" className="text-[10px] h-5 gap-1">
                  <Star className="h-3 w-3" />
                  Obrigatório
                </Badge>
              )}
              {config.allow_multiple && (
                <Badge variant="outline" className="text-[10px] h-5">
                  Múltipla Seleção
                </Badge>
              )}
              {isAddon && (
                <Badge className="text-[10px] h-5 bg-amber-500 text-white">
                  Adicional
                </Badge>
              )}
              {config.track_stock && (
                <Badge variant="outline" className="text-[10px] h-5 gap-1 border-blue-300 text-blue-600">
                  <Package className="h-3 w-3" />
                  Estoque
                </Badge>
              )}
              {showPrices && priceMode === "absolute" && (
                <Badge variant="outline" className="text-[10px] h-5 gap-1 border-green-300 text-green-600">
                  <CircleDollarSign className="h-3 w-3" />
                  Preço Fixo
                </Badge>
              )}
              {config.enable_promo && activePromoCount > 0 && (
                <Badge variant="outline" className="text-[10px] h-5 gap-1 border-red-300 text-red-600">
                  <Tag className="h-3 w-3" />
                  {activePromoCount} promo
                </Badge>
              )}
              {config.enable_images && (
                <Badge variant="outline" className="text-[10px] h-5 gap-1 border-purple-300 text-purple-600">
                  <ImageIcon className="h-3 w-3" />
                  Imagens
                </Badge>
              )}
            </div>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="text-xs text-muted-foreground">
                {config.values.length} {config.values.length === 1 ? "opção" : "opções"}
              </span>
              {!isExpanded && getStockSummary()}
            </div>
          </div>

          <CollapsibleTrigger asChild>
            <Button variant="ghost" size="icon" className="h-8 w-8">
              {isExpanded ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
            </Button>
          </CollapsibleTrigger>

          <Button
            variant="ghost"
            size="icon"
            onClick={onRemove}
            className="h-8 w-8 text-destructive hover:text-destructive"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>

        <CollapsibleContent>
          <div className="p-4 space-y-4 border-t">
            {/* Configuration Toggles */}
            <div className="flex flex-wrap gap-4">
              <div className="flex items-center gap-2">
                <Switch
                  id={`required-${config.id}`}
                  checked={config.is_required}
                  onCheckedChange={(checked) => handleToggle("is_required", checked)}
                />
                <Label htmlFor={`required-${config.id}`} className="text-sm cursor-pointer">
                  Obrigatório
                </Label>
              </div>

              <div className="flex items-center gap-2">
                <Switch
                  id={`multiple-${config.id}`}
                  checked={config.allow_multiple}
                  onCheckedChange={(checked) => handleToggle("allow_multiple", checked)}
                />
                <Label htmlFor={`multiple-${config.id}`} className="text-sm cursor-pointer">
                  Seleção Múltipla
                </Label>
              </div>

              <div className="flex items-center gap-2">
                <Switch
                  id={`prices-${config.id}`}
                  checked={showPrices}
                  onCheckedChange={setShowPrices}
                />
                <Label htmlFor={`prices-${config.id}`} className="text-sm cursor-pointer flex items-center gap-1">
                  <CircleDollarSign className="h-3 w-3" />
                  Definir Preços
                </Label>
              </div>

              <div className="flex items-center gap-2">
                <Switch
                  id={`stock-${config.id}`}
                  checked={showStock}
                  onCheckedChange={handleTrackStockToggle}
                />
                <Label htmlFor={`stock-${config.id}`} className="text-sm cursor-pointer flex items-center gap-1">
                  <Package className="h-3 w-3" />
                  Controlar Estoque
                </Label>
              </div>

              <div className="flex items-center gap-2">
                <Switch
                  id={`promo-${config.id}`}
                  checked={showPromo}
                  onCheckedChange={handleEnablePromoToggle}
                />
                <Label htmlFor={`promo-${config.id}`} className="text-sm cursor-pointer flex items-center gap-1">
                  <Tag className="h-3 w-3" />
                  Promoção
                </Label>
              </div>

              <div className="flex items-center gap-2">
                <Switch
                  id={`images-${config.id}`}
                  checked={showImages}
                  onCheckedChange={handleEnableImagesToggle}
                />
                <Label htmlFor={`images-${config.id}`} className="text-sm cursor-pointer flex items-center gap-1">
                  <ImageIcon className="h-3 w-3" />
                  Imagens
                </Label>
              </div>
            </div>

            {/* Price Mode Selector */}
            {showPrices && !isAddon && (
              <div className="flex items-center gap-3 p-3 bg-green-50 dark:bg-green-950/20 rounded-lg border border-green-200 dark:border-green-800">
                <Label className="text-sm font-medium whitespace-nowrap">Modo de Preço:</Label>
                <Select value={priceMode} onValueChange={(v) => handlePriceModeChange(v as "adjustment" | "absolute")}>
                  <SelectTrigger className="w-48 h-8">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="adjustment">
                      <div className="flex items-center gap-2">
                        <Plus className="h-3 w-3" />
                        <span>Ajuste (+R$)</span>
                      </div>
                    </SelectItem>
                    <SelectItem value="absolute">
                      <div className="flex items-center gap-2">
                        <CircleDollarSign className="h-3 w-3" />
                        <span>Preço Fixo (R$)</span>
                      </div>
                    </SelectItem>
                  </SelectContent>
                </Select>
                <span className="text-xs text-muted-foreground">
                  {priceMode === "adjustment" 
                    ? "Valor será somado ao preço base"
                    : "Valor substitui o preço base quando selecionado"
                  }
                </span>
              </div>
            )}

            {/* Promo Type Selector */}
            {showPromo && (
              <div className="flex items-center gap-3 p-3 bg-red-50 dark:bg-red-950/20 rounded-lg border border-red-200 dark:border-red-800">
                <Label className="text-sm font-medium whitespace-nowrap">Tipo de Desconto:</Label>
                <Select 
                  value={config.promo_type || "percentage"} 
                  onValueChange={(v) => handlePromoTypeChange(v as "percentage" | "fixed_value")}
                >
                  <SelectTrigger className="w-48 h-8">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="percentage">
                      <div className="flex items-center gap-2">
                        <Percent className="h-3 w-3" />
                        <span>Percentual (%)</span>
                      </div>
                    </SelectItem>
                    <SelectItem value="fixed_value">
                      <div className="flex items-center gap-2">
                        <CircleDollarSign className="h-3 w-3" />
                        <span>Valor Fixo (R$)</span>
                      </div>
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}

            {/* Low Stock Threshold */}
            {showStock && (
              <div className="flex items-center gap-2 p-2 bg-blue-50 dark:bg-blue-950/20 rounded-lg border border-blue-200 dark:border-blue-800">
                <Label htmlFor={`threshold-${config.id}`} className="text-sm whitespace-nowrap">
                  Limite estoque baixo:
                </Label>
                <Input
                  id={`threshold-${config.id}`}
                  type="number"
                  min="1"
                  value={config.low_stock_threshold || 5}
                  onChange={(e) => handleLowStockThresholdChange(parseInt(e.target.value) || 5)}
                  className="h-7 w-20 text-xs"
                />
                <span className="text-xs text-muted-foreground">unidades</span>
              </div>
            )}

            {/* Values List */}
            <div className="space-y-2">
              <Label className="text-sm">Opções</Label>
              <div className="space-y-2">
                {config.values.map((value) => {
                  const discountedPrice = getDiscountedPrice(value);
                  const hasPromo = discountedPrice !== null && config.promo_per_value?.[value] && config.promo_per_value[value] > 0;
                  const imageUrl = config.images_per_value?.[value];

                  return (
                    <div
                      key={value}
                      className="p-3 rounded-md border bg-background space-y-2"
                    >
                      {/* Main row */}
                      <div className="flex items-center gap-2">
                        {/* Image thumbnail */}
                        {showImages && (
                          <div className="relative shrink-0">
                            {imageUrl ? (
                              <div className="relative group">
                                <img 
                                  src={imageUrl} 
                                  alt={value}
                                  className="h-10 w-10 rounded object-cover border"
                                />
                                <button
                                  type="button"
                                  onClick={() => handleRemoveImage(value)}
                                  className="absolute -top-1 -right-1 h-4 w-4 bg-red-500 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                                >
                                  <X className="h-2.5 w-2.5" />
                                </button>
                              </div>
                            ) : (
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className="h-10 w-10 p-0"
                                onClick={() => triggerFileInput(value)}
                                disabled={uploadingImage === value}
                              >
                                {uploadingImage === value ? (
                                  <div className="h-4 w-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                                ) : (
                                  <Upload className="h-4 w-4" />
                                )}
                              </Button>
                            )}
                          </div>
                        )}

                        <div className="flex items-center gap-2 flex-1 min-w-0">
                          <span className="text-sm font-medium truncate">{value}</span>
                          {showStock && getStockIndicator(value)}
                          {hasPromo && (
                            <Badge variant="destructive" className="text-[9px] h-5 gap-0.5">
                              🔥 {config.promo_type === "percentage" 
                                ? `-${config.promo_per_value?.[value]}%`
                                : `-R$${config.promo_per_value?.[value]?.toFixed(2)}`
                              }
                            </Badge>
                          )}
                        </div>
                        
                        {showPrices && (
                          <div className="flex items-center gap-1 shrink-0">
                            <span className="text-xs text-muted-foreground">
                              {priceMode === "adjustment" ? "+R$" : "R$"}
                            </span>
                            <Input
                              type="number"
                              step="0.01"
                              min="0"
                              value={config.prices_per_value[value] || 0}
                              onChange={(e) =>
                                handlePriceChange(value, parseFloat(e.target.value) || 0)
                              }
                              className="h-7 w-20 text-xs"
                            />
                          </div>
                        )}
                        
                        {showStock && (
                          <div className="flex items-center gap-1 shrink-0">
                            <span className="text-xs text-muted-foreground">Qtd:</span>
                            <Input
                              type="number"
                              min="0"
                              value={config.stock_per_value?.[value] ?? ""}
                              onChange={(e) => {
                                const val = e.target.value;
                                handleStockChange(value, val === "" ? null : parseInt(val) || 0);
                              }}
                              placeholder="—"
                              className="h-7 w-16 text-xs"
                            />
                          </div>
                        )}
                        
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => handleRemoveValue(value)}
                          className="h-6 w-6 p-0 hover:bg-destructive/20 shrink-0"
                        >
                          <X className="h-3 w-3" />
                        </Button>
                      </div>

                      {/* Promo row */}
                      {showPromo && (
                        <div className="flex items-center gap-2 pl-2 border-l-2 border-red-200">
                          <Tag className="h-3 w-3 text-red-500 shrink-0" />
                          <span className="text-xs text-muted-foreground shrink-0">
                            Desconto:
                          </span>
                          <Input
                            type="number"
                            step={config.promo_type === "percentage" ? "1" : "0.01"}
                            min="0"
                            max={config.promo_type === "percentage" ? "100" : undefined}
                            value={config.promo_per_value?.[value] || 0}
                            onChange={(e) => handlePromoChange(value, parseFloat(e.target.value) || 0)}
                            className="h-6 w-16 text-xs"
                          />
                          <span className="text-xs text-muted-foreground">
                            {config.promo_type === "percentage" ? "%" : "R$"}
                          </span>
                          {hasPromo && discountedPrice !== null && (
                            <span className="text-xs text-green-600 font-medium ml-2">
                              → R$ {discountedPrice.toFixed(2)}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Add New Value */}
              <div className="flex gap-2 mt-2">
                <Input
                  value={newValue}
                  onChange={(e) => setNewValue(e.target.value)}
                  placeholder="Nova opção..."
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddValue();
                    }
                  }}
                  className="flex-1"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleAddValue}
                  disabled={!newValue.trim()}
                >
                  <Plus className="h-4 w-4 mr-1" />
                  Adicionar
                </Button>
              </div>
            </div>
          </div>
        </CollapsibleContent>
      </Collapsible>
    </Card>
  );
};