import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { CheckCircle, Info } from "lucide-react";
import { motion } from "framer-motion";
import { normalizePhoneBR } from "@/lib/whatsapp";
import { useCustomerAuth } from "@/hooks/useCustomerAuth";
import { useNavigate } from "react-router-dom";

interface OrderSuccessModalProps {
  open: boolean;
  onClose: () => void;
  orderData: any;
  store: any;
}

export const OrderSuccessModal = ({
  open,
  onClose,
  orderData,
  store,
}: OrderSuccessModalProps) => {
  const { isAuthenticated } = useCustomerAuth();
  const navigate = useNavigate();

  if (!orderData) return null;

  const whatsappUrl = `https://wa.me/${normalizePhoneBR(store?.whatsapp || "")}?text=${encodeURIComponent(
    `Olá! Realizei um pedido (#${orderData.order_number})`
  )}`;

  const handleCreateAccount = () => {
    const searchParams = new URLSearchParams({
      name: orderData.customer_name || "",
      email: orderData.customer_email || "",
      phone: orderData.customer_phone || "",
      order_id: orderData.id || "",
    });
    navigate(`/cliente/auth?${searchParams.toString()}`);
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-[90%] sm:max-w-lg max-h-[90vh] overflow-y-auto bg-white border-slate-200 rounded-xl">
        <DialogHeader className="space-y-2">
          <div className="flex flex-col items-center text-center space-y-2">
            {/* Success icon */}
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", duration: 0.5 }}
              className="w-16 h-16 bg-gradient-to-br from-green-400 to-emerald-500 rounded-full flex items-center justify-center shadow-lg"
            >
              <CheckCircle className="w-9 h-9 text-white" />
            </motion.div>

            <DialogTitle className="text-xl md:text-2xl font-bold text-slate-900">
              Pedido Enviado!
            </DialogTitle>

            <DialogDescription className="text-slate-600 text-sm">
              Seu pedido #{orderData.order_number} foi enviado para o WhatsApp da
              loja
            </DialogDescription>
          </div>
        </DialogHeader>

        {/* Oferecer criação de conta se não autenticado */}
        {!isAuthenticated && (
          <Alert className="bg-blue-50 border-blue-200">
            <Info className="h-4 w-4 text-blue-600" />
            <AlertDescription className="text-sm">
              <p className="font-semibold text-blue-900 mb-2">
                💡 Quer acompanhar seu pedido?
              </p>
              <p className="text-blue-700 mb-3">
                Crie uma conta agora (rápido e grátis). Seus dados já estão preenchidos, basta criar uma senha.
              </p>
              <Button
                size="sm"
                onClick={handleCreateAccount}
                className="bg-blue-600 hover:bg-blue-700"
              >
                Criar uma conta agora
              </Button>
            </AlertDescription>
          </Alert>
        )}

        {/* Order summary */}
        <div className="space-y-3 py-2">
          <Separator />

          <div className="space-y-2">
            <h4 className="font-semibold text-slate-900 text-sm">Resumo do Pedido</h4>

            <div className="bg-slate-50 rounded-lg p-3 space-y-2">
              {orderData.items?.map((item: any) => (
                <div key={item.product_id} className="flex justify-between text-xs">
                  <span className="text-slate-600">
                    {item.quantity}x {item.product_name}
                  </span>
                  <span className="font-medium text-slate-900">
                    R$ {Number(item?.total_price ?? (item?.unit_price ?? 0) * (item?.quantity ?? 0)).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>
              ))}

              <Separator />

              <div className="flex justify-between text-sm font-bold">
                <span>Total</span>
                <span className="text-green-600">
                  R$ {Number(orderData?.total_amount ?? 0).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>
            </div>
          </div>

        </div>

        <DialogFooter className="flex flex-col-reverse sm:flex-row gap-2 pt-3 mt-2">
          <Button
            variant="outline"
            onClick={onClose}
            className="w-full sm:flex-1"
          >
            Voltar ao Catálogo
          </Button>

          <Button
            asChild
            className="w-full sm:flex-1 bg-green-600 hover:bg-green-700"
          >
            <a href={whatsappUrl} target="_blank" rel="noopener noreferrer">
              <svg
                className="w-4 h-4 mr-2"
                fill="currentColor"
                viewBox="0 0 24 24"
              >
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
              </svg>
              Confirmar Pedido no WhatsApp
            </a>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
