import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { X, Plus, Sparkles } from "lucide-react";
import { toast } from "sonner";

interface VariantAttributeTypeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAdd: (attributeType: AttributeType) => void;
  existingTypes: AttributeType[];
}

export interface AttributeType {
  name: string;
  values: string[];
}

const PREDEFINED_TYPES = [
  { name: "Tamanho", suggestions: ["PP", "P", "M", "G", "GG", "XG", "XXG"] },
  { name: "Cor", suggestions: ["Branco", "Preto", "Azul", "Vermelho", "Verde", "Amarelo", "Rosa"] },
  { name: "Material", suggestions: ["Algodão", "Poliéster", "Linho", "Seda", "Viscose"] },
  { name: "Acabamento", suggestions: ["Liso", "Estampado", "Bordado", "Texturizado"] },
  { name: "Voltagem", suggestions: ["110V", "220V", "Bivolt"] },
  { name: "Sabor", suggestions: ["Chocolate", "Morango", "Baunilha", "Coco", "Limão"] },
  { name: "Peso", suggestions: ["100g", "250g", "500g", "1kg"] },
  { name: "Capacidade", suggestions: ["500ml", "1L", "2L", "5L"] },
];

export const VariantAttributeTypeDialog = ({
  open,
  onOpenChange,
  onAdd,
  existingTypes,
}: VariantAttributeTypeDialogProps) => {
  const [typeName, setTypeName] = useState("");
  const [typeValues, setTypeValues] = useState<string[]>([]);
  const [currentValue, setCurrentValue] = useState("");
  const [showPredefined, setShowPredefined] = useState(true);

  const handleAddValue = () => {
    if (!currentValue.trim()) return;
    if (typeValues.includes(currentValue.trim())) {
      toast.error("Este valor já foi adicionado");
      return;
    }
    setTypeValues([...typeValues, currentValue.trim()]);
    setCurrentValue("");
  };

  const handleRemoveValue = (value: string) => {
    setTypeValues(typeValues.filter((v) => v !== value));
  };

  const handleUsePredefined = (preset: typeof PREDEFINED_TYPES[0]) => {
    setTypeName(preset.name);
    setTypeValues(preset.suggestions);
    setShowPredefined(false);
  };

  const handleSave = () => {
    if (!typeName.trim()) {
      toast.error("Digite um nome para o tipo de variação");
      return;
    }
    if (typeValues.length === 0) {
      toast.error("Adicione pelo menos uma opção");
      return;
    }
    if (existingTypes.some((t) => t.name.toLowerCase() === typeName.toLowerCase())) {
      toast.error("Já existe um tipo com este nome");
      return;
    }

    onAdd({ name: typeName.trim(), values: typeValues });
    handleClose();
  };

  const handleClose = () => {
    setTypeName("");
    setTypeValues([]);
    setCurrentValue("");
    setShowPredefined(true);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Adicionar Tipo de Variação</DialogTitle>
          <DialogDescription className="sr-only">
            Adicionar novo tipo de variação ao produto
          </DialogDescription>
        </DialogHeader>

        {showPredefined && (
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-primary" />
              <Label>Tipos Sugeridos</Label>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
              {PREDEFINED_TYPES.filter(
                (preset) => !existingTypes.some((t) => t.name === preset.name)
              ).map((preset) => (
                <Button
                  key={preset.name}
                  variant="outline"
                  className="justify-start"
                  onClick={() => handleUsePredefined(preset)}
                >
                  {preset.name}
                </Button>
              ))}
            </div>
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-background px-2 text-muted-foreground">
                  Ou crie um tipo personalizado
                </span>
              </div>
            </div>
          </div>
        )}

        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="type-name">Nome do Tipo *</Label>
            <Input
              id="type-name"
              placeholder="Ex: Tamanho, Cor, Material, Voltagem..."
              value={typeName}
              onChange={(e) => setTypeName(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="type-value">Opções *</Label>
            <div className="flex gap-2">
              <Input
                id="type-value"
                placeholder="Ex: P, M, G..."
                value={currentValue}
                onChange={(e) => setCurrentValue(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleAddValue();
                  }
                }}
              />
              <Button type="button" onClick={handleAddValue} size="icon">
                <Plus className="h-4 w-4" />
              </Button>
            </div>
            {typeValues.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-2">
                {typeValues.map((value) => (
                  <Badge key={value} variant="secondary" className="gap-1">
                    {value}
                    <button
                      type="button"
                      onClick={() => handleRemoveValue(value)}
                      className="ml-1 hover:text-destructive"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </Badge>
                ))}
              </div>
            )}
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={handleClose}>
            Cancelar
          </Button>
          <Button onClick={handleSave}>Adicionar Tipo</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
