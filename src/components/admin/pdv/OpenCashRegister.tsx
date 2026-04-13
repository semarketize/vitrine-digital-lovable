import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { DollarSign } from "lucide-react";

interface OpenCashRegisterProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  storeId: string;
  userId: string;
  onOpened: () => void;
}

export const OpenCashRegister = ({ open, onOpenChange, storeId, userId, onOpened }: OpenCashRegisterProps) => {
  const [amount, setAmount] = useState("");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);

  const handleOpen = async () => {
    setLoading(true);
    const { error } = await supabase.from("cash_registers").insert({
      store_id: storeId,
      opened_by: userId,
      opening_amount: parseFloat(amount) || 0,
      notes: notes || null,
      status: "open",
    } as any);

    if (error) {
      toast.error("Erro ao abrir caixa");
      console.error(error);
    } else {
      toast.success("Caixa aberto com sucesso!");
      setAmount("");
      setNotes("");
      onOpened();
      onOpenChange(false);
    }
    setLoading(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <DollarSign className="h-5 w-5 text-primary" />
            Abrir Caixa
          </DialogTitle>
          <DialogDescription>
            Informe quanto dinheiro físico está no caixa agora. Esse valor será usado para calcular o saldo ao final do turno.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div>
            <Label>Valor inicial em caixa (R$)</Label>
            <Input
              type="number"
              step="0.01"
              min="0"
              placeholder="0,00"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="mt-1"
            />
          </div>
          <div>
            <Label>Observações (opcional)</Label>
            <Textarea
              placeholder="Ex: Troco separado, etc."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="mt-1"
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button onClick={handleOpen} disabled={loading}>
            {loading ? "Abrindo..." : "Abrir Caixa"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
