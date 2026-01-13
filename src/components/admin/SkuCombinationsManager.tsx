import { useState, useEffect, useMemo } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  Barcode, 
  RefreshCw, 
  Copy, 
  Check, 
  Edit2, 
  AlertCircle,
  Package,
  Sparkles
} from "lucide-react";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { toast } from "sonner";
import { VariantTypeConfig } from "./VariantTypeCard";
import {
  generateAllSkuCombinations,
  regenerateAllSkus,
  validateSkuUniqueness,
  SkuCombination,
  SkuSettings,
} from "@/lib/skuGenerator";

interface SkuCombinationsManagerProps {
  variantSettings: VariantTypeConfig[];
  productId?: string;
  storePrefix?: string;
  skuSettings: SkuSettings;
  onSkuSettingsChange: (settings: SkuSettings) => void;
}

export const SkuCombinationsManager = ({
  variantSettings,
  productId = "NOVO",
  storePrefix,
  skuSettings,
  onSkuSettingsChange,
}: SkuCombinationsManagerProps) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [editingSku, setEditingSku] = useState<string | null>(null);
  const [editValue, setEditValue] = useState("");
  const [copiedSku, setCopiedSku] = useState<string | null>(null);
  const [customPrefix, setCustomPrefix] = useState(skuSettings.sku_prefix || "");

  // Gera combinações baseado nas variações configuradas
  const combinations = useMemo(() => {
    return generateAllSkuCombinations(productId, variantSettings, storePrefix || customPrefix);
  }, [productId, variantSettings, storePrefix, customPrefix]);

  // Auto-gera SKUs quando habilitado ou quando combinações mudam
  useEffect(() => {
    if (skuSettings.enable_sku && combinations.length > 0) {
      const currentSkus = skuSettings.skus_per_combination || {};
      const needsUpdate = combinations.some(
        combo => !currentSkus[combo.combinationKey]
      );

      if (needsUpdate) {
        const newSkus = { ...currentSkus };
        for (const combo of combinations) {
          if (!newSkus[combo.combinationKey]) {
            newSkus[combo.combinationKey] = combo.sku;
          }
        }
        
        // Remove SKUs de combinações que não existem mais
        const validKeys = new Set(combinations.map(c => c.combinationKey));
        for (const key of Object.keys(newSkus)) {
          if (!validKeys.has(key)) {
            delete newSkus[key];
          }
        }

        onSkuSettingsChange({
          ...skuSettings,
          skus_per_combination: newSkus,
        });
      }
    }
  }, [skuSettings.enable_sku, combinations]);

  const handleToggleEnable = (enabled: boolean) => {
    if (enabled && combinations.length === 0) {
      toast.error("Adicione pelo menos uma variação com opções primeiro");
      return;
    }

    const newSkus = enabled
      ? regenerateAllSkus(combinations, productId, storePrefix || customPrefix)
      : {};

    onSkuSettingsChange({
      ...skuSettings,
      enable_sku: enabled,
      skus_per_combination: newSkus,
    });

    if (enabled) {
      toast.success(`${combinations.length} SKUs gerados automaticamente`);
    }
  };

  const handlePrefixChange = (newPrefix: string) => {
    setCustomPrefix(newPrefix.toUpperCase().replace(/[^A-Z0-9]/g, '').substring(0, 6));
  };

  const handleApplyPrefix = () => {
    const newSkus = regenerateAllSkus(
      combinations,
      productId,
      customPrefix || storePrefix
    );

    onSkuSettingsChange({
      ...skuSettings,
      sku_prefix: customPrefix,
      skus_per_combination: newSkus,
    });

    toast.success("SKUs regenerados com novo prefixo");
  };

  const handleRegenerateAll = () => {
    const newSkus = regenerateAllSkus(
      combinations,
      productId,
      customPrefix || storePrefix
    );

    onSkuSettingsChange({
      ...skuSettings,
      skus_per_combination: newSkus,
    });

    toast.success("Todos os SKUs foram regenerados");
  };

  const handleEditSku = (combinationKey: string, newSku: string) => {
    const currentSkus = skuSettings.skus_per_combination || {};
    
    // Valida unicidade
    if (!validateSkuUniqueness(newSku, currentSkus, combinationKey)) {
      toast.error("Este SKU já está em uso por outra combinação");
      return;
    }

    onSkuSettingsChange({
      ...skuSettings,
      skus_per_combination: {
        ...currentSkus,
        [combinationKey]: newSku.toUpperCase(),
      },
    });

    setEditingSku(null);
    setEditValue("");
    toast.success("SKU atualizado");
  };

  const handleCopySku = (sku: string) => {
    navigator.clipboard.writeText(sku);
    setCopiedSku(sku);
    setTimeout(() => setCopiedSku(null), 2000);
  };

  const startEditing = (combinationKey: string, currentSku: string) => {
    setEditingSku(combinationKey);
    setEditValue(currentSku);
  };

  const cancelEditing = () => {
    setEditingSku(null);
    setEditValue("");
  };

  const regularVariants = variantSettings.filter(v => !v.is_addon && v.values.length > 0);
  const hasVariants = regularVariants.length > 0;

  if (!hasVariants) {
    return null;
  }

  return (
    <Card className="p-4 space-y-4 border-purple-200 bg-purple-50/30 dark:bg-purple-950/10">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Barcode className="h-5 w-5 text-purple-600" />
          <div>
            <h4 className="font-semibold text-purple-900 dark:text-purple-100">
              SKUs Automáticos
            </h4>
            <p className="text-sm text-purple-700 dark:text-purple-300">
              Códigos únicos para controle de estoque e integração
            </p>
          </div>
        </div>
        <Switch
          checked={skuSettings.enable_sku}
          onCheckedChange={handleToggleEnable}
        />
      </div>

      {skuSettings.enable_sku && (
        <Collapsible open={isExpanded} onOpenChange={setIsExpanded}>
          <CollapsibleTrigger asChild>
            <Button
              variant="ghost"
              size="sm"
              className="w-full justify-between text-purple-700"
            >
              <span className="flex items-center gap-2">
                <Package className="h-4 w-4" />
                {combinations.length} combinações
              </span>
              <Badge variant="secondary" className="gap-1">
                {isExpanded ? "Ocultar" : "Ver SKUs"}
              </Badge>
            </Button>
          </CollapsibleTrigger>

          <CollapsibleContent className="space-y-4 pt-4">
            {/* Prefix Configuration */}
            <div className="flex items-end gap-2">
              <div className="flex-1">
                <Label className="text-sm text-muted-foreground">
                  Prefixo personalizado (opcional)
                </Label>
                <Input
                  value={customPrefix}
                  onChange={(e) => handlePrefixChange(e.target.value)}
                  placeholder="Ex: LOJA"
                  maxLength={6}
                  className="uppercase"
                />
              </div>
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      onClick={handleApplyPrefix}
                    >
                      <Sparkles className="h-4 w-4" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Aplicar prefixo a todos os SKUs</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      onClick={handleRegenerateAll}
                    >
                      <RefreshCw className="h-4 w-4" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Regenerar todos os SKUs</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>

            {/* SKU List */}
            <ScrollArea className="h-[300px] pr-4">
              <div className="space-y-2">
                {combinations.map((combo) => {
                  const currentSku = skuSettings.skus_per_combination?.[combo.combinationKey] || combo.sku;
                  const isEditing = editingSku === combo.combinationKey;

                  return (
                    <div
                      key={combo.combinationKey}
                      className="flex items-center justify-between p-3 rounded-lg bg-white dark:bg-gray-900 border"
                    >
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">
                          {combo.displayName}
                        </p>
                        {combo.stockQuantity !== null && (
                          <p className="text-xs text-muted-foreground">
                            Estoque: {combo.stockQuantity}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-2 ml-2">
                        {isEditing ? (
                          <>
                            <Input
                              value={editValue}
                              onChange={(e) => setEditValue(e.target.value.toUpperCase())}
                              className="w-32 h-8 text-xs uppercase"
                              autoFocus
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  handleEditSku(combo.combinationKey, editValue);
                                } else if (e.key === 'Escape') {
                                  cancelEditing();
                                }
                              }}
                            />
                            <Button
                              type="button"
                              size="icon"
                              variant="ghost"
                              className="h-8 w-8"
                              onClick={() => handleEditSku(combo.combinationKey, editValue)}
                            >
                              <Check className="h-4 w-4 text-green-600" />
                            </Button>
                          </>
                        ) : (
                          <>
                            <code className="px-2 py-1 bg-purple-100 dark:bg-purple-900 rounded text-xs font-mono">
                              {currentSku}
                            </code>
                            <TooltipProvider>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button
                                    type="button"
                                    size="icon"
                                    variant="ghost"
                                    className="h-8 w-8"
                                    onClick={() => startEditing(combo.combinationKey, currentSku)}
                                  >
                                    <Edit2 className="h-3 w-3" />
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent>
                                  <p>Editar SKU</p>
                                </TooltipContent>
                              </Tooltip>
                            </TooltipProvider>
                            <TooltipProvider>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button
                                    type="button"
                                    size="icon"
                                    variant="ghost"
                                    className="h-8 w-8"
                                    onClick={() => handleCopySku(currentSku)}
                                  >
                                    {copiedSku === currentSku ? (
                                      <Check className="h-3 w-3 text-green-600" />
                                    ) : (
                                      <Copy className="h-3 w-3" />
                                    )}
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent>
                                  <p>Copiar SKU</p>
                                </TooltipContent>
                              </Tooltip>
                            </TooltipProvider>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </ScrollArea>

            <Alert className="bg-purple-100 border-purple-200">
              <AlertCircle className="h-4 w-4 text-purple-600" />
              <AlertDescription className="text-purple-700 text-xs">
                Os SKUs são salvos junto com o produto e podem ser usados para
                integração com ERPs, marketplaces e controle de estoque.
              </AlertDescription>
            </Alert>
          </CollapsibleContent>
        </Collapsible>
      )}
    </Card>
  );
};
