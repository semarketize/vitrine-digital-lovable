import { Dialog, DialogContent } from "@/components/ui/dialog";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";

interface StorePreviewDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  storeSlug: string;
}

const StorePreviewDialog = ({ open, onOpenChange, storeSlug }: StorePreviewDialogProps) => {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[95vw] h-[95vh] p-0">
        <div className="flex items-center justify-between p-4 border-b bg-background">
          <div className="flex items-center gap-2">
            <div className="text-sm font-semibold">Preview da Vitrine Digital</div>
            <div className="text-xs text-muted-foreground">/{storeSlug}</div>
          </div>
          <Button variant="ghost" size="icon" onClick={() => onOpenChange(false)}>
            <X className="h-4 w-4" />
          </Button>
        </div>
        <iframe
          src={`/store/${storeSlug}`}
          className="w-full h-full"
          title="Store Preview"
        />
      </DialogContent>
    </Dialog>
  );
};

export default StorePreviewDialog;
