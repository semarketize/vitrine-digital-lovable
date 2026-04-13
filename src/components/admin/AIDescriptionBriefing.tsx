import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Sparkles, Loader2 } from "lucide-react";

interface AIDescriptionBriefingProps {
  isGenerating: boolean;
  onGenerate: (briefing: BriefingData) => void;
  disabled?: boolean;
  type: "product" | "store";
}

export interface BriefingData {
  differentials: string;
  target_audience: string;
  tone: string;
}

const TONES = [
  { value: "profissional", label: "Profissional" },
  { value: "descontraido", label: "Descontraído" },
  { value: "luxo", label: "Luxo" },
  { value: "jovem", label: "Jovem" },
];

export function AIDescriptionBriefing({ isGenerating, onGenerate, disabled, type }: AIDescriptionBriefingProps) {
  const [open, setOpen] = useState(false);
  const [differentials, setDifferentials] = useState("");
  const [targetAudience, setTargetAudience] = useState("");
  const [tone, setTone] = useState("");

  const handleGenerate = () => {
    onGenerate({ differentials, target_audience: targetAudience, tone });
    setOpen(false);
  };

  const diffPlaceholder = type === "product"
    ? "Ex: feito à mão, algodão orgânico"
    : "Ex: atendimento personalizado, 10 anos no mercado";

  const audiencePlaceholder = type === "product"
    ? "Ex: mulheres 25-40 anos"
    : "Ex: empresas de médio porte";

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="gap-1.5"
          disabled={disabled || isGenerating}
        >
          {isGenerating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
          {isGenerating ? "Gerando..." : "Gerar com IA"}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80 overflow-visible" align="start" side="bottom" avoidCollisions>
        <div className="space-y-3">
          <div>
            <h4 className="font-medium text-sm flex items-center gap-1.5">
              <Sparkles className="h-4 w-4 text-primary" />
              Gerar Descrição com IA
            </h4>
            <p className="text-xs text-muted-foreground mt-1">
              Preencha para uma descrição mais personalizada (opcional)
            </p>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="ai-differentials" className="text-xs">Diferenciais</Label>
            <Input
              id="ai-differentials"
              placeholder={diffPlaceholder}
              value={differentials}
              onChange={e => setDifferentials(e.target.value)}
              className="h-8 text-xs"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="ai-audience" className="text-xs">Público-alvo</Label>
            <Input
              id="ai-audience"
              placeholder={audiencePlaceholder}
              value={targetAudience}
              onChange={e => setTargetAudience(e.target.value)}
              className="h-8 text-xs"
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs">Tom da descrição</Label>
            <Select value={tone} onValueChange={setTone}>
              <SelectTrigger className="h-8 text-xs">
                <SelectValue placeholder="Selecione (opcional)" />
              </SelectTrigger>
              <SelectContent>
                {TONES.map(t => (
                  <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <Button
            type="button"
            size="sm"
            className="w-full gap-1.5"
            onClick={handleGenerate}
            disabled={isGenerating}
          >
            {isGenerating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
            {isGenerating ? "Gerando..." : "Gerar Descrição"}
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
