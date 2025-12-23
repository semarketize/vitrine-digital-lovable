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
  Settings2,
  ChevronDown,
  ChevronUp,
  Star,
  CircleDollarSign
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
    });
    setNewValue("");
  };

  const handleRemoveValue = (value: string) => {
    const newPrices = { ...config.prices_per_value };
    delete newPrices[value];

    onChange({
      ...config,
      values: config.values.filter((v) => v !== value),
      prices_per_value: newPrices,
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

  const handleToggle = (field: keyof VariantTypeConfig, value: boolean) => {
    onChange({
      ...config,
      [field]: value,
    });
  };

  const getIconColor = () => {
    if (isAddon) return "text-amber-600";
    if (config.is_required) return "text-blue-600";
    return "text-slate-600";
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
            <div className="flex items-center gap-2">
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
            </div>
            <div className="text-xs text-muted-foreground mt-0.5">
              {config.values.length} {config.values.length === 1 ? "opção" : "opções"}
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
            </div>

            {/* Values List */}
            <div className="space-y-2">
              <Label className="text-sm">Opções</Label>
              <div className="flex flex-wrap gap-2">
                {config.values.map((value) => (
                  <div
                    key={value}
                    className={cn(
                      "flex items-center gap-1 px-2 py-1 rounded-md border bg-background",
                      showPrices && "flex-col items-stretch gap-2 p-2"
                    )}
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium">{value}</span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => handleRemoveValue(value)}
                        className="h-5 w-5 p-0 hover:bg-destructive/20"
                      >
                        <X className="h-3 w-3" />
                      </Button>
                    </div>
                    {showPrices && (
                      <div className="flex items-center gap-1">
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