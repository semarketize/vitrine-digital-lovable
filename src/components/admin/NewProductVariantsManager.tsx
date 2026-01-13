import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { 
  Plus, 
  Layers, 
  Gift, 
  AlertCircle, 
  CheckCircle2,
  HelpCircle,
  Sparkles
} from "lucide-react";
import { VariantTypeCard, VariantTypeConfig } from "./VariantTypeCard";
import { SkuCombinationsManager } from "./SkuCombinationsManager";
import { SkuSettings } from "@/lib/skuGenerator";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface NewProductVariantsManagerProps {
  enabled: boolean;
  onEnabledChange: (enabled: boolean) => void;
  variantSettings: VariantTypeConfig[];
  onVariantSettingsChange: (settings: VariantTypeConfig[]) => void;
  storeId?: string;
  productId?: string;
  skuSettings: SkuSettings;
  onSkuSettingsChange: (settings: SkuSettings) => void;
}

const PREDEFINED_TYPES = [
  { name: "Tamanho", values: ["P", "M", "G", "GG"], icon: "📏" },
  { name: "Cor", values: ["Preto", "Branco", "Azul", "Vermelho"], icon: "🎨" },
  { name: "Material", values: ["Algodão", "Poliéster", "Linho"], icon: "🧵" },
  { name: "Sabor", values: ["Chocolate", "Morango", "Baunilha"], icon: "🍫" },
  { name: "Tamanho da Porção", values: ["Individual", "Família", "Festa"], icon: "🍰" },
];

export const NewProductVariantsManager = ({
  enabled,
  onEnabledChange,
  variantSettings,
  onVariantSettingsChange,
  storeId,
  productId,
  skuSettings,
  onSkuSettingsChange,
}: NewProductVariantsManagerProps) => {
  const [showNewTypeDialog, setShowNewTypeDialog] = useState(false);
  const [newTypeName, setNewTypeName] = useState("");
  const [isAddon, setIsAddon] = useState(false);

  // Separate regular variants from addons
  const regularVariants = variantSettings.filter((v) => !v.is_addon);
  const addonVariants = variantSettings.filter((v) => v.is_addon);

  const handleAddType = (name: string, values: string[] = [], addon: boolean = false) => {
    if (!name.trim()) {
      toast.error("Nome do tipo é obrigatório");
      return;
    }

    if (variantSettings.some((v) => v.name.toLowerCase() === name.toLowerCase())) {
      toast.error("Já existe uma variação com este nome");
      return;
    }

    const newType: VariantTypeConfig = {
      id: crypto.randomUUID(),
      name: name.trim(),
      values: values,
      is_required: !addon, // Addons are optional by default
      allow_multiple: addon, // Addons allow multiple by default
      is_addon: addon,
      price_type: addon ? "per_selection" : "fixed",
      prices_per_value: values.reduce((acc, v) => ({ ...acc, [v]: 0 }), {}),
      // Stock control fields (default: disabled)
      track_stock: false,
      stock_per_value: {},
      low_stock_threshold: 5,
    };

    onVariantSettingsChange([...variantSettings, newType]);
    setNewTypeName("");
    setShowNewTypeDialog(false);
    toast.success(`${addon ? "Adicional" : "Variação"} "${name}" criado!`);
  };

  const handleUsePredefined = (predefined: typeof PREDEFINED_TYPES[0]) => {
    handleAddType(predefined.name, predefined.values, false);
    setShowNewTypeDialog(false);
  };

  const handleUpdateType = (id: string, config: VariantTypeConfig) => {
    onVariantSettingsChange(
      variantSettings.map((v) => (v.id === id ? config : v))
    );
  };

  const handleRemoveType = (id: string) => {
    onVariantSettingsChange(variantSettings.filter((v) => v.id !== id));
    toast.success("Tipo removido");
  };

  const totalOptions = variantSettings.reduce((acc, v) => acc + v.values.length, 0);
  const hasRequiredWithoutValues = variantSettings.some(
    (v) => v.is_required && v.values.length === 0
  );

  if (!enabled) {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-3 p-4 rounded-lg bg-muted/50 border">
          <Switch
            id="has_variants"
            checked={enabled}
            onCheckedChange={onEnabledChange}
          />
          <div className="flex-1">
            <Label htmlFor="has_variants" className="cursor-pointer font-medium">
              Este produto tem variações ou adicionais
            </Label>
            <p className="text-sm text-muted-foreground mt-0.5">
              Ative para produtos com diferentes tamanhos, cores, sabores ou extras opcionais
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Toggle */}
      <div className="flex items-center gap-3 p-4 rounded-lg bg-primary/5 border border-primary/20">
        <Switch
          id="has_variants"
          checked={enabled}
          onCheckedChange={onEnabledChange}
        />
        <div className="flex-1">
          <Label htmlFor="has_variants" className="cursor-pointer font-medium">
            Este produto tem variações ou adicionais
          </Label>
        </div>
        {totalOptions > 0 && (
          <Badge variant="secondary" className="gap-1">
            <CheckCircle2 className="h-3 w-3" />
            {totalOptions} opções configuradas
          </Badge>
        )}
      </div>

      {/* Validation Alert */}
      {hasRequiredWithoutValues && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            Existem variações obrigatórias sem opções. Adicione pelo menos uma opção para cada.
          </AlertDescription>
        </Alert>
      )}

      {/* Regular Variants Section */}
      <Card className="p-4 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Layers className="h-5 w-5 text-blue-600" />
            <div>
              <h4 className="font-semibold">Variações do Produto</h4>
              <p className="text-sm text-muted-foreground">
                Opções como tamanho, cor, material
              </p>
            </div>
          </div>
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setIsAddon(false);
                    setShowNewTypeDialog(true);
                  }}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Nova Variação
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>Adicione um novo tipo de variação</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>

        {regularVariants.length > 0 ? (
          <div className="space-y-3">
            {regularVariants.map((config) => (
              <VariantTypeCard
                key={config.id}
                config={config}
                onChange={(updated) => handleUpdateType(config.id, updated)}
                onRemove={() => handleRemoveType(config.id)}
                storeId={storeId}
              />
            ))}
          </div>
        ) : (
          <div className="text-center py-8 text-muted-foreground border-2 border-dashed rounded-lg">
            <Layers className="h-8 w-8 mx-auto mb-2 opacity-50" />
            <p>Nenhuma variação adicionada</p>
            <p className="text-sm">Clique em "Nova Variação" para começar</p>
          </div>
        )}
      </Card>

      {/* Addons Section */}
      <Card className="p-4 space-y-4 border-amber-200 bg-amber-50/30 dark:bg-amber-950/10">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Gift className="h-5 w-5 text-amber-600" />
            <div>
              <h4 className="font-semibold text-amber-900 dark:text-amber-100">
                Adicionais do Produto
              </h4>
              <p className="text-sm text-amber-700 dark:text-amber-300">
                Extras que o cliente pode escolher (cobertura, complementos)
              </p>
            </div>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              setIsAddon(true);
              setShowNewTypeDialog(true);
            }}
            className="border-amber-300 hover:bg-amber-100"
          >
            <Plus className="h-4 w-4 mr-2" />
            Novo Adicional
          </Button>
        </div>

        {addonVariants.length > 0 ? (
          <div className="space-y-3">
            {addonVariants.map((config) => (
              <VariantTypeCard
                key={config.id}
                config={config}
                onChange={(updated) => handleUpdateType(config.id, updated)}
                onRemove={() => handleRemoveType(config.id)}
                isAddon
                storeId={storeId}
              />
            ))}
          </div>
        ) : (
          <div className="text-center py-6 text-amber-700 dark:text-amber-300 border-2 border-dashed border-amber-200 rounded-lg">
            <Gift className="h-8 w-8 mx-auto mb-2 opacity-50" />
            <p>Nenhum adicional configurado</p>
            <p className="text-sm">Perfeito para coberturas, complementos, embalagens</p>
          </div>
        )}
      </Card>

      {/* SKU Manager - Only show if there are regular variants */}
      {regularVariants.length > 0 && (
        <SkuCombinationsManager
          variantSettings={variantSettings}
          productId={productId}
          skuSettings={skuSettings}
          onSkuSettingsChange={onSkuSettingsChange}
        />
      )}

      {/* Info Box */}
      <Alert className="bg-blue-50 border-blue-200 dark:bg-blue-950/20 dark:border-blue-800">
        <Sparkles className="h-4 w-4 text-blue-600" />
        <AlertDescription className="text-blue-700 dark:text-blue-300">
          <strong>Como funciona:</strong>
          <ul className="list-disc ml-4 mt-1 space-y-1">
            <li><strong>Variações:</strong> O cliente seleciona UMA opção por tipo (ex: Tamanho M)</li>
            <li><strong>Adicionais:</strong> O cliente pode escolher VÁRIAS opções (ex: Chocolate + Morango)</li>
            <li>Variações <strong>obrigatórias</strong> devem ser selecionadas antes de adicionar ao carrinho</li>
            <li>Use o <strong>ajuste de preço</strong> para cobrar diferente por opção</li>
          </ul>
        </AlertDescription>
      </Alert>

      {/* New Type Dialog */}
      <Dialog open={showNewTypeDialog} onOpenChange={setShowNewTypeDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {isAddon ? (
                <>
                  <Gift className="h-5 w-5 text-amber-600" />
                  Novo Adicional
                </>
              ) : (
                <>
                  <Layers className="h-5 w-5 text-blue-600" />
                  Nova Variação
                </>
              )}
            </DialogTitle>
            <DialogDescription className="sr-only">
              Criar novo tipo de variação ou adicional
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {/* Quick Start */}
            {!isAddon && (
              <div className="space-y-2">
                <Label className="text-sm text-muted-foreground">Início rápido:</Label>
                <div className="flex flex-wrap gap-2">
                  {PREDEFINED_TYPES.map((type) => (
                    <Button
                      key={type.name}
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleUsePredefined(type)}
                      disabled={variantSettings.some(
                        (v) => v.name.toLowerCase() === type.name.toLowerCase()
                      )}
                      className="gap-1"
                    >
                      <span>{type.icon}</span>
                      {type.name}
                    </Button>
                  ))}
                </div>
              </div>
            )}

            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-background px-2 text-muted-foreground">
                  ou crie um novo
                </span>
              </div>
            </div>

            {/* Custom Name Input */}
            <div className="space-y-2">
              <Label>Nome do {isAddon ? "Adicional" : "Tipo de Variação"}</Label>
              <Input
                value={newTypeName}
                onChange={(e) => setNewTypeName(e.target.value)}
                placeholder={isAddon ? "Ex: Coberturas, Complementos" : "Ex: Voltagem, Estampa"}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleAddType(newTypeName, [], isAddon);
                  }
                }}
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setShowNewTypeDialog(false)}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              onClick={() => handleAddType(newTypeName, [], isAddon)}
              disabled={!newTypeName.trim()}
            >
              <Plus className="h-4 w-4 mr-2" />
              Criar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};