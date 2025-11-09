import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Share2, Minus, Plus, ShoppingCart } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

interface ProductDetailsDialogProps {
  product: any;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAddToCart: (product: any, quantity: number) => void;
}

export const ProductDetailsDialog = ({ product, open, onOpenChange, onAddToCart }: ProductDetailsDialogProps) => {
  const minimumQty = product?.minimum_order_quantity || 1;
  const [quantity, setQuantity] = useState(minimumQty);
  const [selectedColor, setSelectedColor] = useState(product?.colors?.[0] || null);

  if (!product) return null;

  const discount = product.original_price
    ? Math.round(((product.original_price - product.current_price) / product.original_price) * 100)
    : 0;

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: product.name,
        text: product.description,
        url: window.location.href,
      });
    } else {
      navigator.clipboard.writeText(window.location.href);
      toast.success("Link copiado para a área de transferência!");
    }
  };

  const handleAddToCart = () => {
    onAddToCart(product, quantity);
    setQuantity(1);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto border-2">
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500" />
        <div className="grid md:grid-cols-2 gap-6">
          <div className="space-y-4">
            <div className="aspect-square rounded-lg overflow-hidden bg-muted">
              {product.product_images?.[0] ? (
                <img
                  src={product.product_images[0].image_url}
                  alt={product.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                  Sem imagem
                </div>
              )}
            </div>
          </div>

          <div className="space-y-6">
            <div>
              <h2 className="text-2xl font-bold mb-4 text-slate-900">{product.name}</h2>
              <div className="flex items-center gap-4 flex-wrap">
                <div className="text-4xl font-bold text-green-600 flex items-center gap-1">
                  <span className="text-xl">R$</span>
                  {product.current_price.toFixed(2)}
                </div>
                {product.original_price && (
                  <div className="flex flex-col items-start gap-1">
                    <span className="text-lg text-slate-400 line-through font-medium">
                      R$ {product.original_price.toFixed(2)}
                    </span>
                    <Badge className="bg-red-500 text-white border-0 shadow-md">
                      🔥 {discount}% OFF
                    </Badge>
                  </div>
                )}
              </div>
              {product.payment_conditions && (
                <p className="text-sm text-green-600 mt-3 font-semibold">{product.payment_conditions}</p>
              )}
            </div>

            {product.description && (
              <div>
                <h3 className="font-semibold mb-2">Descrição</h3>
                <p className="text-muted-foreground whitespace-pre-wrap">
                  {product.description}
                </p>
              </div>
            )}

            {product.colors && product.colors.length > 0 && (
              <div>
                <h3 className="font-bold mb-3 text-slate-700">Cores Disponíveis</h3>
                <div className="flex gap-2 flex-wrap">
                  {product.colors.map((color: string) => (
                    <button
                      key={color}
                      onClick={() => setSelectedColor(color)}
                      className={`px-4 py-2.5 rounded-lg border-2 font-semibold text-sm transition-all duration-200 ${
                        selectedColor === color
                          ? "border-blue-500 bg-blue-50 text-blue-700 shadow-md scale-105"
                          : "border-slate-200 hover:border-blue-300 hover:bg-slate-50"
                      }`}
                    >
                      {color}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div>
              <h3 className="font-bold mb-3 text-slate-700">Quantidade</h3>
              <div className="flex items-center gap-3 bg-slate-50 rounded-lg p-1 w-fit border-2 border-slate-200">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setQuantity(Math.max(minimumQty, quantity - 1))}
                  disabled={quantity <= minimumQty}
                  className="rounded-md hover:bg-white"
                >
                  <Minus className="h-4 w-4" />
                </Button>
                <span className="w-12 text-center font-bold text-lg">{quantity}</span>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setQuantity(quantity + 1)}
                  className="rounded-md hover:bg-white"
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
              {minimumQty > 1 && (
                <p className="text-xs text-muted-foreground mt-2">
                  Pedido mínimo: {minimumQty} unidades
                </p>
              )}
            </div>

            <div className="flex gap-3">
              <Button 
                className="flex-1 h-14 text-lg font-bold shadow-xl hover:shadow-2xl transition-all duration-300 hover:-translate-y-0.5" 
                size="lg" 
                onClick={handleAddToCart}
              >
                <ShoppingCart className="mr-2 h-6 w-6" />
                Adicionar ao Carrinho
              </Button>
              <Button 
                variant="outline" 
                size="lg" 
                onClick={handleShare}
                className="h-14 px-5 border-2 hover:bg-slate-50"
              >
                <Share2 className="h-5 w-5" />
              </Button>
            </div>

            <div className="grid grid-cols-3 gap-4 pt-6 border-t-2 border-slate-100">
              <div className="text-center p-3 rounded-lg bg-green-50 border border-green-100">
                <div className="text-3xl mb-2">🚚</div>
                <div className="text-xs font-bold text-green-700">Entrega Rápida</div>
              </div>
              <div className="text-center p-3 rounded-lg bg-blue-50 border border-blue-100">
                <div className="text-3xl mb-2">✅</div>
                <div className="text-xs font-bold text-blue-700">Garantia de Qualidade</div>
              </div>
              <div className="text-center p-3 rounded-lg bg-purple-50 border border-purple-100">
                <div className="text-3xl mb-2">💬</div>
                <div className="text-xs font-bold text-purple-700">Atendimento Especializado</div>
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};