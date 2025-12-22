import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Plus, Edit2, Trash2, Grid3x3, X, Image as ImageIcon, AlertCircle, CheckCircle2, Sparkles } from "lucide-react";
import { VariantAttributeTypeDialog, AttributeType } from "./VariantAttributeTypeDialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { toast } from "sonner";

interface ProductVariant {
  id?: string;
  sku: string;
  variant_name: string;
  attributes: Record<string, string>;
  stock_quantity: number | null;
  price_adjustment: number;
  image_url?: string;
  is_active: boolean;
  track_stock?: boolean; // Individual stock tracking control
}

interface ProductVariantsManagerProps {
  enabled: boolean;
  onEnabledChange: (enabled: boolean) => void;
  attributeTypes: AttributeType[];
  onAttributeTypesChange: (types: AttributeType[]) => void;
  variants: ProductVariant[];
  onVariantsChange: (variants: ProductVariant[]) => void;
  trackStock: boolean;
}

export const ProductVariantsManager = ({
  enabled,
  onEnabledChange,
  attributeTypes,
  onAttributeTypesChange,
  variants,
  onVariantsChange,
  trackStock,
}: ProductVariantsManagerProps) => {
  const [showTypeDialog, setShowTypeDialog] = useState(false);
  const [editingVariant, setEditingVariant] = useState<number | null>(null);

  // Auto-generate combinations when attribute types change - with proper guard
  useEffect(() => {
    if (enabled && attributeTypes.length > 0 && variants.length === 0) {
      // Only auto-generate if enabled and no variants exist yet
      generateCombinations();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attributeTypes.length, enabled]);

  const handleAddAttributeType = (type: AttributeType) => {
    onAttributeTypesChange([...attributeTypes, type]);
    toast.success(`Tipo "${type.name}" adicionado com sucesso`);
  };

  const handleRemoveAttributeType = (typeName: string) => {
    onAttributeTypesChange(attributeTypes.filter((t) => t.name !== typeName));
    // Remove variants that use this attribute type
    const updatedVariants = variants.filter(
      (v) => !Object.keys(v.attributes).includes(typeName.toLowerCase())
    );
    onVariantsChange(updatedVariants);
    toast.success(`Tipo "${typeName}" removido`);
  };

  const generateCombinations = () => {
    if (attributeTypes.length === 0) {
      toast.error("Adicione pelo menos um tipo de atributo");
      return;
    }

    const combinations: ProductVariant[] = [];
    
    const generate = (index: number, current: Record<string, string>) => {
      if (index === attributeTypes.length) {
        const variantName = Object.values(current).join(" - ");
        const sku = `VAR-${crypto.randomUUID().substring(0, 8).toUpperCase()}`;
        
        combinations.push({
          sku,
          variant_name: variantName,
          attributes: current,
          stock_quantity: trackStock ? 0 : null,
          price_adjustment: 0,
          is_active: true,
          track_stock: trackStock,
        });
        return;
      }

      const type = attributeTypes[index];
      type.values.forEach((value) => {
        generate(index + 1, {
          ...current,
          [type.name.toLowerCase()]: value,
        });
      });
    };

    generate(0, {});
    onVariantsChange(combinations);
    toast.success(`${combinations.length} variações geradas`);
  };

  const handleAddManualVariant = () => {
    if (attributeTypes.length === 0) {
      toast.error("Adicione pelo menos um tipo de atributo primeiro");
      return;
    }

    const newVariant: ProductVariant = {
      sku: `VAR-${crypto.randomUUID().substring(0, 8).toUpperCase()}`,
      variant_name: "Nova Variação",
      attributes: {},
      stock_quantity: trackStock ? 0 : null,
      price_adjustment: 0,
      is_active: true,
      track_stock: trackStock,
    };

    onVariantsChange([...variants, newVariant]);
    setEditingVariant(variants.length);
  };

  const handleUpdateVariant = (index: number, field: keyof ProductVariant, value: any) => {
    const updated = [...variants];
    updated[index] = { ...updated[index], [field]: value };
    
    // Auto-generate variant name from attributes
    if (field === "attributes") {
      updated[index].variant_name = Object.values(value).filter(v => v).join(" - ") || "Variação";
    }
    
    // When toggling track_stock, set or clear stock_quantity
    if (field === "track_stock") {
      updated[index].stock_quantity = value ? 0 : null;
    }
    
    onVariantsChange(updated);
  };

  const handleRemoveVariant = (index: number) => {
    onVariantsChange(variants.filter((_, i) => i !== index));
    toast.success("Variação removida");
  };

  if (!enabled) {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <Switch
            id="has_variants"
            checked={enabled}
            onCheckedChange={onEnabledChange}
          />
          <Label htmlFor="has_variants" className="cursor-pointer">
            Este produto tem variações
          </Label>
        </div>
        <p className="text-sm text-muted-foreground">
          Ative esta opção para produtos com diferentes tamanhos, cores, materiais, etc.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <Switch
          id="has_variants"
          checked={enabled}
          onCheckedChange={onEnabledChange}
        />
        <Label htmlFor="has_variants" className="cursor-pointer">
          Este produto tem variações
        </Label>
      </div>

      {/* Attribute Types Section */}
      <Card className="p-4 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h4 className="font-semibold">Tipos de Atributos</h4>
            <p className="text-sm text-muted-foreground">
              Defina os tipos de variação (ex: Tamanho, Cor)
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setShowTypeDialog(true)}
          >
            <Plus className="h-4 w-4 mr-2" />
            Adicionar Tipo
          </Button>
        </div>

        {attributeTypes.length > 0 ? (
          <div className="space-y-2">
            {attributeTypes.map((type) => (
              <Card key={type.name} className="p-3">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="font-medium">{type.name}</span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => handleRemoveAttributeType(type.name)}
                      >
                        <X className="h-3 w-3" />
                      </Button>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {type.values.map((value) => (
                        <Badge key={value} variant="secondary" className="text-xs">
                          {value}
                        </Badge>
                      ))}
                    </div>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        ) : (
          <div className="text-center py-6 text-muted-foreground">
            Nenhum tipo de atributo definido
          </div>
        )}
      </Card>

      {/* Status Badge */}
      {attributeTypes.length > 0 && (
        <div className="flex items-center gap-2">
          {variants.length > 0 ? (
            <Badge variant="default" className="gap-1">
              <CheckCircle2 className="h-3 w-3" />
              {variants.length} {variants.length === 1 ? 'variação pronta' : 'variações prontas'}
            </Badge>
          ) : (
            <Badge variant="destructive" className="gap-1">
              <AlertCircle className="h-3 w-3" />
              Variações não geradas
            </Badge>
          )}
        </div>
      )}

      {/* Alert when types exist but variants don't */}
      {attributeTypes.length > 0 && variants.length === 0 && (
        <Alert className="border-yellow-500 bg-yellow-50 dark:bg-yellow-950/20">
          <AlertCircle className="h-4 w-4 text-yellow-600" />
          <AlertDescription className="text-yellow-800 dark:text-yellow-200">
            <strong>Atenção!</strong> Você definiu tipos de atributos mas as variações ainda não foram geradas.
            <br />
            As variações serão geradas automaticamente, ou você pode clicar no botão abaixo para gerá-las manualmente.
          </AlertDescription>
        </Alert>
      )}

      {/* Variants Section */}
      {attributeTypes.length > 0 && (
        <Card className="p-4 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="font-semibold">Variações do Produto</h4>
              <p className="text-sm text-muted-foreground">
                {variants.length} variação(ões) cadastrada(s)
              </p>
            </div>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={generateCombinations}
              >
                <Grid3x3 className="h-4 w-4 mr-2" />
                Gerar Combinações
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleAddManualVariant}
              >
                <Plus className="h-4 w-4 mr-2" />
                Adicionar Manual
              </Button>
            </div>
          </div>

          {variants.length > 0 ? (
            <div className="border rounded-lg overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>SKU</TableHead>
                    <TableHead>Variação</TableHead>
                    {attributeTypes.map((type) => (
                      <TableHead key={type.name}>{type.name}</TableHead>
                    ))}
                    <TableHead>Controlar Estoque</TableHead>
                    <TableHead>Estoque</TableHead>
                    <TableHead>Ajuste Preço</TableHead>
                    <TableHead className="w-[100px]">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {variants.map((variant, index) => (
                    <TableRow key={index}>
                      <TableCell>
                        <Input
                          value={variant.sku}
                          onChange={(e) =>
                            handleUpdateVariant(index, "sku", e.target.value)
                          }
                          className="h-8 text-xs"
                        />
                      </TableCell>
                      <TableCell className="font-medium min-w-[150px]">
                        {variant.variant_name || "—"}
                      </TableCell>
                      {attributeTypes.map((type) => (
                        <TableCell key={type.name}>
                          <select
                            value={variant.attributes[type.name.toLowerCase()] || ""}
                            onChange={(e) => {
                              const newAttributes = {
                                ...variant.attributes,
                                [type.name.toLowerCase()]: e.target.value,
                              };
                              handleUpdateVariant(index, "attributes", newAttributes);
                            }}
                            className="h-8 w-full rounded-md border border-input bg-background px-3 text-xs"
                          >
                            <option value="">Selecione</option>
                            {type.values.map((value) => (
                              <option key={value} value={value}>
                                {value}
                              </option>
                            ))}
                          </select>
                        </TableCell>
                      ))}
                      <TableCell>
                        <Switch
                          checked={variant.track_stock ?? false}
                          onCheckedChange={(checked) =>
                            handleUpdateVariant(index, "track_stock", checked)
                          }
                        />
                      </TableCell>
                      <TableCell>
                        {variant.track_stock ? (
                          <Input
                            type="number"
                            value={variant.stock_quantity || 0}
                            onChange={(e) =>
                              handleUpdateVariant(
                                index,
                                "stock_quantity",
                                parseInt(e.target.value) || 0
                              )
                            }
                            className="h-8 w-20 text-xs"
                          />
                        ) : (
                          <span className="text-xs text-muted-foreground">Sem controle</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <Input
                          type="number"
                          step="0.01"
                          value={variant.price_adjustment}
                          onChange={(e) =>
                            handleUpdateVariant(
                              index,
                              "price_adjustment",
                              parseFloat(e.target.value) || 0
                            )
                          }
                          className="h-8 w-24 text-xs"
                          placeholder="0.00"
                        />
                      </TableCell>
                      <TableCell>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => handleRemoveVariant(index)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              <p>Nenhuma variação criada ainda</p>
              <p className="text-sm">
                Use "Gerar Combinações" ou "Adicionar Manual" acima
              </p>
            </div>
          )}
        </Card>
      )}

      <VariantAttributeTypeDialog
        open={showTypeDialog}
        onOpenChange={setShowTypeDialog}
        onAdd={handleAddAttributeType}
        existingTypes={attributeTypes}
      />
    </div>
  );
};
