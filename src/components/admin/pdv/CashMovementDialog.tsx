import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { ArrowDownCircle, ArrowUpCircle } from "lucide-react";

interface CashMovementDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  type: "withdrawal" | "supply";
  registerId: string;
  storeId: string;
  userId: string;
  onSaved: () => void;
}

export const CashMovementDialog = ({ open, onOpenChange, type, registerId, storeId, userId, onSaved }: CashMovementDialogProps) => {
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);

  const isWithdrawal = type === "withdrawal";

  const handleSave = async () => {
    const value = parseFloat(amount);
    if (!value || value <= 0) {
      toast.error("Informe um valor válido");
      return;
    }

    setLoading(true);
    const { error } = await supabase.from("cash_movements").insert({
      cash_register_id: registerId,
      store_id: storeId,
      type,
      amount: value,
      description: description || (isWithdrawal ? "Retirada de dinheiro" : "Entrada de dinheiro"),
      created_by: userId,
    } as any);

    if (error) {
      toast.error("Erro ao registrar movimentação");
      console.error(error);
    } else {
      toast.success(isWithdrawal ? "Retirada registrada" : "Entrada registrada");
      setAmount("");
      setDescription("");
      onSaved();
      onOpenChange(false);
    }
    setLoading(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {isWithdrawal ? (
              <ArrowDownCircle className="h-5 w-5 text-destructive" />
            ) : (
              <ArrowUpCircle className="h-5 w-5 text-green-600" />
            )}
            {isWithdrawal ? "Retirada de Dinheiro" : "Entrada de Dinheiro"}
          </DialogTitle>
          <DialogDescription>
            {isWithdrawal
              ? "Registre quando retirar dinheiro do caixa (ex: pagamento a fornecedor, troco para outro caixa)."
              : "Registre quando colocar dinheiro no caixa (ex: troco adicional, reforço de caixa)."}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div>
            <Label>Valor (R$)</Label>
            <Input
              type="number"
              step="0.01"
              min="0.01"
              placeholder="0,00"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="mt-1"
              autoFocus
            />
          </div>
          <div>
            <Label>Descrição (opcional)</Label>
            <Textarea
              placeholder={isWithdrawal ? "Ex: Pagamento de fornecedor, troco para outro caixa" : "Ex: Troco adicional, reforço de caixa"}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="mt-1"
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button onClick={handleSave} disabled={loading} variant={isWithdrawal ? "destructive" : "default"}>
            {loading ? "Salvando..." : "Confirmar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
