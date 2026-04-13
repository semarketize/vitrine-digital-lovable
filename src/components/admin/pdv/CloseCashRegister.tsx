import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Lock, TrendingUp, TrendingDown, Minus } from "lucide-react";

interface CloseCashRegisterProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  registerId: string;
  expectedAmount: number;
  onClosed: () => void;
}

export const CloseCashRegister = ({ open, onOpenChange, registerId, expectedAmount, onClosed }: CloseCashRegisterProps) => {
  const [closingAmount, setClosingAmount] = useState("");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);

  const declared = parseFloat(closingAmount) || 0;
  const difference = declared - expectedAmount;

  const handleClose = async () => {
    setLoading(true);
    const { error } = await supabase
      .from("cash_registers")
      .update({
        status: "closed",
        closed_at: new Date().toISOString(),
        closing_amount: declared,
        expected_amount: expectedAmount,
        difference,
        notes: notes || null,
      } as any)
      .eq("id", registerId);

    if (error) {
      toast.error("Erro ao fechar caixa");
      console.error(error);
    } else {
      toast.success("Caixa fechado com sucesso!");
      onClosed();
      onOpenChange(false);
    }
    setLoading(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Lock className="h-5 w-5 text-destructive" />
            Fechar Caixa
          </DialogTitle>
          <DialogDescription>
            Conte o dinheiro físico no caixa e informe o valor abaixo. O sistema irá comparar com o valor esperado.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="bg-muted/50 rounded-lg p-4">
            <p className="text-sm text-muted-foreground">Valor esperado pelo sistema</p>
            <p className="text-2xl font-bold">R$ {expectedAmount.toFixed(2)}</p>
          </div>

          <div>
            <Label>Valor contado no caixa (R$)</Label>
            <Input
              type="number"
              step="0.01"
              min="0"
              placeholder="0,00"
              value={closingAmount}
              onChange={(e) => setClosingAmount(e.target.value)}
              className="mt-1 text-lg"
              autoFocus
            />
          </div>

          {closingAmount && (
            <div className={`rounded-lg p-3 flex items-center gap-2 ${
              difference > 0 ? "bg-green-50 text-green-700 dark:bg-green-950 dark:text-green-300" :
              difference < 0 ? "bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300" :
              "bg-muted text-muted-foreground"
            }`}>
              {difference > 0 ? <TrendingUp className="h-4 w-4" /> :
               difference < 0 ? <TrendingDown className="h-4 w-4" /> :
               <Minus className="h-4 w-4" />}
              <span className="text-sm font-medium">
                Diferença: {difference > 0 ? "+" : ""}R$ {difference.toFixed(2)}
                {difference === 0 && " — Caixa bateu! ✅"}
              </span>
            </div>
          )}

          <div>
            <Label>Observações (opcional)</Label>
            <Textarea
              placeholder="Ex: motivo da diferença, etc."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="mt-1"
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button variant="destructive" onClick={handleClose} disabled={loading}>
            {loading ? "Fechando..." : "Fechar Caixa"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
