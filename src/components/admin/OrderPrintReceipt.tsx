import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Printer, Receipt, FileText } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { useState } from "react";

interface OrderItem {
  id: string;
  product_name: string;
  quantity: number;
  unit_price: number;
  total_price: number;
  variant_name?: string;
}

interface OrderData {
  order_number: string;
  customer_name: string;
  customer_phone: string;
  customer_document?: string;
  created_at: string;
  subtotal: number;
  shipping_fee: number;
  discount_amount: number;
  total_amount: number;
  payment_method?: string;
  coupon_code?: string;
  delivery_option?: string;
  delivery_address?: string;
  order_items: OrderItem[];
}

interface OrderPrintReceiptProps {
  order: OrderData | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const paymentLabels: Record<string, string> = {
  pix: "PIX",
  money: "Dinheiro",
  credit_card: "Cartão de Crédito",
  debit_card: "Cartão de Débito",
  boleto: "Boleto",
};

const formatCurrency = (v: number) =>
  `R$ ${v.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

function printContent(html: string) {
  const win = window.open("", "_blank", "width=800,height=600");
  if (!win) return;
  win.document.write(html);
  win.document.close();
  win.focus();
  setTimeout(() => win.print(), 300);
}

function esc(s: unknown): string {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function buildThermal(order: OrderData) {
  const date = format(new Date(order.created_at), "dd/MM/yyyy HH:mm", { locale: ptBR });
  const items = order.order_items
    .map(
      (i) =>
        `<tr><td style="text-align:left">${i.quantity}x ${esc(i.product_name)}${i.variant_name ? `<br><small>${esc(i.variant_name)}</small>` : ""}</td><td style="text-align:right">${formatCurrency(i.total_price)}</td></tr>`
    )
    .join("");

  return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Recibo</title>
<style>*{margin:0;padding:0;box-sizing:border-box}body{font-family:'Courier New',monospace;font-size:12px;width:280px;margin:0 auto;padding:8px}
.center{text-align:center}.line{border-top:1px dashed #000;margin:6px 0}table{width:100%;border-collapse:collapse}td{padding:2px 0;vertical-align:top}
.bold{font-weight:bold}@media print{@page{margin:0;size:80mm auto}body{width:100%}}</style></head>
<body>
<div class="center bold" style="font-size:14px">PEDIDO #${esc(order.order_number)}</div>
<div class="center" style="font-size:10px">${esc(date)}</div>
<div class="line"></div>
<div class="bold">Cliente: ${esc(order.customer_name)}</div>
${order.customer_phone ? `<div>Tel: ${esc(order.customer_phone)}</div>` : ""}
<div class="line"></div>
<table>${items}</table>
<div class="line"></div>
<table>
<tr><td>Subtotal</td><td style="text-align:right">${formatCurrency(order.subtotal)}</td></tr>
${order.shipping_fee > 0 ? `<tr><td>Frete</td><td style="text-align:right">${formatCurrency(order.shipping_fee)}</td></tr>` : ""}
${order.discount_amount > 0 ? `<tr><td>Desconto${order.coupon_code ? ` (${esc(order.coupon_code)})` : ""}</td><td style="text-align:right">-${formatCurrency(order.discount_amount)}</td></tr>` : ""}
<tr class="bold"><td>TOTAL</td><td style="text-align:right">${formatCurrency(order.total_amount)}</td></tr>
</table>
${order.payment_method ? `<div class="line"></div><div>Pagamento: ${esc(paymentLabels[order.payment_method] || order.payment_method)}</div>` : ""}
<div class="line"></div>
<div class="center" style="font-size:10px;margin-top:8px">Obrigado pela preferência!</div>
</body></html>`;
}

function buildA4(order: OrderData) {
  const date = format(new Date(order.created_at), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR });
  const rows = order.order_items
    .map(
      (i) =>
        `<tr><td>${esc(i.product_name)}${i.variant_name ? `<br><small style="color:#666">${esc(i.variant_name)}</small>` : ""}</td><td style="text-align:center">${i.quantity}</td><td style="text-align:right">${formatCurrency(i.unit_price)}</td><td style="text-align:right">${formatCurrency(i.total_price)}</td></tr>`
    )
    .join("");

  return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Pedido #${esc(order.order_number)}</title>
<style>*{margin:0;padding:0;box-sizing:border-box}body{font-family:Arial,sans-serif;font-size:13px;max-width:700px;margin:0 auto;padding:24px}
h1{font-size:20px;margin-bottom:4px}table{width:100%;border-collapse:collapse;margin:12px 0}th,td{padding:6px 8px;border-bottom:1px solid #ddd;text-align:left}
th{background:#f5f5f5;font-weight:600}.section{margin:16px 0}.totals td{border:none;padding:3px 8px}
@media print{@page{margin:15mm}}</style></head>
<body>
<h1>Pedido #${esc(order.order_number)}</h1>
<div style="color:#666;margin-bottom:16px">${esc(date)}</div>
<div class="section"><strong>Cliente</strong><br>${esc(order.customer_name)}<br>${esc(order.customer_phone)}${order.customer_document ? `<br>Doc: ${esc(order.customer_document)}` : ""}${order.delivery_address ? `<br><br><strong>Endereço:</strong> ${esc(order.delivery_address)}` : ""}</div>
<table><thead><tr><th>Produto</th><th style="text-align:center">Qtd</th><th style="text-align:right">Unit.</th><th style="text-align:right">Total</th></tr></thead><tbody>${rows}</tbody></table>
<table class="totals" style="width:300px;margin-left:auto">
<tr><td>Subtotal</td><td style="text-align:right">${formatCurrency(order.subtotal)}</td></tr>
${order.shipping_fee > 0 ? `<tr><td>Frete</td><td style="text-align:right">${formatCurrency(order.shipping_fee)}</td></tr>` : ""}
${order.discount_amount > 0 ? `<tr><td style="color:green">Desconto${order.coupon_code ? ` (${esc(order.coupon_code)})` : ""}</td><td style="text-align:right;color:green">-${formatCurrency(order.discount_amount)}</td></tr>` : ""}
<tr style="font-weight:bold;font-size:15px;border-top:2px solid #000"><td style="padding-top:8px">Total</td><td style="text-align:right;padding-top:8px">${formatCurrency(order.total_amount)}</td></tr>
</table>
${order.payment_method ? `<div class="section"><strong>Forma de Pagamento:</strong> ${esc(paymentLabels[order.payment_method] || order.payment_method)}</div>` : ""}
</body></html>`;
}

export const OrderPrintReceipt = ({ order, open, onOpenChange }: OrderPrintReceiptProps) => {
  const [format, setFormat] = useState<"thermal" | "a4" | null>(null);

  if (!order) return null;

  const handlePrint = (type: "thermal" | "a4") => {
    const html = type === "thermal" ? buildThermal(order) : buildA4(order);
    printContent(html);
    onOpenChange(false);
    setFormat(null);
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { onOpenChange(v); if (!v) setFormat(null); }}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Printer className="h-5 w-5" />
            Imprimir Pedido #{order.order_number}
          </DialogTitle>
          <DialogDescription>Escolha o formato de impressão</DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-3 mt-2">
          <Button
            variant="outline"
            className="h-24 flex-col gap-2"
            onClick={() => handlePrint("thermal")}
          >
            <Receipt className="h-8 w-8" />
            <span className="text-xs font-medium">Térmica (80mm)</span>
          </Button>
          <Button
            variant="outline"
            className="h-24 flex-col gap-2"
            onClick={() => handlePrint("a4")}
          >
            <FileText className="h-8 w-8" />
            <span className="text-xs font-medium">Normal (A4)</span>
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
