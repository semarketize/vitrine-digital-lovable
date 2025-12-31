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
import { Textarea } from "@/components/ui/textarea";
import { StickyNote } from "lucide-react";

interface AddNoteDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (note: string) => void;
  currentNote?: string;
}

export const AddNoteDialog = ({
  open,
  onOpenChange,
  onConfirm,
  currentNote = "",
}: AddNoteDialogProps) => {
  const [note, setNote] = useState(currentNote);

  const handleConfirm = () => {
    onConfirm(note);
    setNote("");
  };

  const handleOpenChange = (open: boolean) => {
    if (open) {
      setNote(currentNote);
    }
    onOpenChange(open);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <StickyNote className="w-5 h-5 text-muted-foreground" />
            Adicionar Nota
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <p className="text-sm text-muted-foreground">
            Adicione observações sobre este carrinho para acompanhamento interno.
          </p>

          <div className="space-y-2">
            <Label htmlFor="cart-note">Nota</Label>
            <Textarea
              id="cart-note"
              placeholder="Ex: Cliente pediu para ligar amanhã às 14h..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="min-h-[100px]"
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button onClick={handleConfirm}>
            Salvar Nota
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
