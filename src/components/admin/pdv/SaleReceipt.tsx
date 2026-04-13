import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Printer, MessageCircle } from "lucide-react";
import { useRef } from "react";

interface ReceiptItem {
  name: string;
  quantity: number;
  unitPrice: number;
  total: number;
}

interface SaleReceiptProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  storeName: string;
  orderNumber: string;
  items: ReceiptItem[];
  subtotal: number;
  total: number;
  paymentMethod: string;
  customerName?: string;
  customerPhone?: string;
  date: Date;
}

export const SaleReceipt = ({ open, onOpenChange, storeName, orderNumber, items, subtotal, total, paymentMethod, customerName, customerPhone, date }: SaleReceiptProps) => {
  const receiptRef = useRef<HTMLDivElement>(null);

  const handlePrint = () => {
    const content = receiptRef.current;
    if (!content) return;

    const printWindow = window.open("", "_blank");
    if (!printWindow) return;

    printWindow.document.write(`
      <html><head><title>Recibo ${orderNumber}</title>
      <style>
        body { font-family: monospace; font-size: 12px; width: 280px; margin: 0 auto; padding: 10px; }
        .center { text-align: center; }
        .line { border-top: 1px dashed #000; margin: 8px 0; }
        .row { display: flex; justify-content: space-between; }
        .bold { font-weight: bold; }
        @media print { body { width: 100%; } }
      </style></head><body>
      ${content.innerHTML}
      <script>window.print(); window.close();</script>
      </body></html>
    `);
    printWindow.document.close();
  };

  const handleWhatsApp = () => {
    if (!customerPhone) return;
    const phone = customerPhone.replace(/\D/g, "");
    const text = `*${storeName}*\nRecibo: ${orderNumber}\n\n${items.map(i => `${i.quantity}x ${i.name} - R$ ${i.total.toFixed(2)}`).join("\n")}\n\n*Total: R$ ${total.toFixed(2)}*\nPagamento: ${paymentMethod}\n\nObrigado pela compra!`;
    window.open(`https://wa.me/55${phone}?text=${encodeURIComponent(text)}`, "_blank");
  };

  const paymentLabels: Record<string, string> = {
    money: "Dinheiro", pix: "PIX", credit: "Cartão de Crédito", debit: "Cartão de Débito", boleto: "Boleto",
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Recibo da Venda</DialogTitle>
        </DialogHeader>

        <div ref={receiptRef} className="font-mono text-xs space-y-2 bg-white text-black p-4 rounded border">
          <div className="center text-center">
            <p className="bold font-bold text-sm">{storeName}</p>
            <p>Recibo #{orderNumber}</p>
            <p>{date.toLocaleString("pt-BR")}</p>
          </div>
          <div className="line border-t border-dashed border-gray-400 my-2" />
          {customerName && <p>Cliente: {customerName}</p>}
          <div className="line border-t border-dashed border-gray-400 my-2" />
          {items.map((item, i) => (
            <div key={i} className="row flex justify-between">
              <span>{item.quantity}x {item.name}</span>
              <span>R$ {item.total.toFixed(2)}</span>
            </div>
          ))}
          <div className="line border-t border-dashed border-gray-400 my-2" />
          <div className="row flex justify-between bold font-bold">
            <span>TOTAL</span>
            <span>R$ {total.toFixed(2)}</span>
          </div>
          <p>Pagamento: {paymentLabels[paymentMethod] || paymentMethod}</p>
          <div className="line border-t border-dashed border-gray-400 my-2" />
          <p className="center text-center text-[10px]">Obrigado pela preferência!</p>
        </div>

        <DialogFooter className="flex gap-2">
          <Button variant="outline" onClick={handlePrint} className="flex-1">
            <Printer className="h-4 w-4 mr-2" /> Imprimir
          </Button>
          {customerPhone && (
            <Button variant="outline" onClick={handleWhatsApp} className="flex-1">
              <MessageCircle className="h-4 w-4 mr-2" /> WhatsApp
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
