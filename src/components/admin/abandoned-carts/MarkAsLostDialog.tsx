import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";
import { XCircle } from "lucide-react";

const LOST_REASONS = [
  { value: "no_response", label: "Cliente não respondeu" },
  { value: "gave_up", label: "Cliente desistiu da compra" },
  { value: "unavailable", label: "Produto indisponível" },
  { value: "price_high", label: "Preço/frete alto" },
  { value: "competitor", label: "Comprou em outro lugar" },
  { value: "other", label: "Outro motivo" },
];

interface MarkAsLostDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (reason: string) => void;
}

export const MarkAsLostDialog = ({
  open,
  onOpenChange,
  onConfirm,
}: MarkAsLostDialogProps) => {
  const [selectedReason, setSelectedReason] = useState("no_response");
  const [customReason, setCustomReason] = useState("");

  const handleConfirm = () => {
    const reason = selectedReason === "other" 
      ? customReason || "Outro motivo" 
      : LOST_REASONS.find(r => r.value === selectedReason)?.label || selectedReason;
    onConfirm(reason);
    setSelectedReason("no_response");
    setCustomReason("");
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <XCircle className="w-5 h-5 text-muted-foreground" />
            Marcar como Perdido
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <p className="text-sm text-muted-foreground">
            Selecione o motivo pelo qual este carrinho foi perdido. Isso ajudará a identificar padrões e melhorar sua conversão.
          </p>

          <RadioGroup value={selectedReason} onValueChange={setSelectedReason}>
            {LOST_REASONS.map((reason) => (
              <div key={reason.value} className="flex items-center space-x-2">
                <RadioGroupItem value={reason.value} id={reason.value} />
                <Label htmlFor={reason.value} className="cursor-pointer">
                  {reason.label}
                </Label>
              </div>
            ))}
          </RadioGroup>

          {selectedReason === "other" && (
            <div className="space-y-2">
              <Label htmlFor="custom-reason">Descreva o motivo</Label>
              <Textarea
                id="custom-reason"
                placeholder="Informe o motivo..."
                value={customReason}
                onChange={(e) => setCustomReason(e.target.value)}
                className="min-h-[80px]"
              />
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button onClick={handleConfirm}>
            Confirmar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
