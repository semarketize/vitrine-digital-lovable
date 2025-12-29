import { useState } from "react";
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
  Package
} from "lucide-react";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { cn } from "@/lib/utils";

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
}

interface VariantTypeCardProps {
  config: VariantTypeConfig;
  onChange: (config: VariantTypeConfig) => void;
  onRemove: () => void;
  isAddon?: boolean;
}

export const VariantTypeCard = ({
  config,
  onChange,
  onRemove,
  isAddon = false,
}: VariantTypeCardProps) => {
  const [newValue, setNewValue] = useState("");
  const [isExpanded, setIsExpanded] = useState(true);
  const [showPrices, setShowPrices] = useState(
    isAddon || Object.values(config.prices_per_value).some((p) => p !== 0)
  );
  const [showStock, setShowStock] = useState(config.track_stock ?? false);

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
    });
    setNewValue("");
  };

  const handleRemoveValue = (value: string) => {
    const newPrices = { ...config.prices_per_value };
    delete newPrices[value];

    const newStock = { ...(config.stock_per_value || {}) };
    delete newStock[value];

    onChange({
      ...config,
      values: config.values.filter((v) => v !== value),
      prices_per_value: newPrices,
      stock_per_value: newStock,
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

  const handleToggle = (field: keyof VariantTypeConfig, value: boolean) => {
    onChange({
      ...config,
      [field]: value,
    });
  };

  const handleTrackStockToggle = (checked: boolean) => {
    setShowStock(checked);
    onChange({
      ...config,
      track_stock: checked,
      // Initialize stock values if enabling
      stock_per_value: checked 
        ? config.values.reduce((acc, v) => ({ 
            ...acc, 
            [v]: config.stock_per_value?.[v] ?? null 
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

  return (
    <Card className={cn(
      "overflow-hidden transition-all duration-200",
      isAddon ? "border-amber-200 bg-amber-50/30 dark:bg-amber-950/10" : "border-slate-200"
    )}>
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
                  Ajuste de Preço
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
            </div>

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
                {config.values.map((value) => (
                  <div
                    key={value}
                    className="flex items-center gap-2 p-2 rounded-md border bg-background"
                  >
                    <div className="flex items-center gap-2 flex-1 min-w-0">
                      <span className="text-sm font-medium truncate">{value}</span>
                      {showStock && getStockIndicator(value)}
                    </div>
                    
                    {showPrices && (
                      <div className="flex items-center gap-1 shrink-0">
                        <span className="text-xs text-muted-foreground">+R$</span>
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
                ))}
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
