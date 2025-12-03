import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Minus, Plus, Trash2, ShoppingBag, Info } from "lucide-react";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";
import { useCustomerAuth } from "@/hooks/useCustomerAuth";
import { useCustomerAddresses } from "@/hooks/useCustomerAddresses";
import { Link } from "react-router-dom";
import { AddressSelector } from "./AddressSelector";

interface CartItem {
  product: any;
  quantity: number;
  variant?: any;
}

interface CartSidebarProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  items: CartItem[];
  storeId?: string;
  storeSlug?: string;
  onUpdateQuantity: (productId: string, quantity: number, variantId?: string | null) => void;
  onRemoveItem: (productId: string, variantId?: string | null) => void;
  onCheckout: (checkoutData: any) => void;
  storeWhatsapp?: string;
}

export const CartSidebar = ({
  open,
  onOpenChange,
  items,
  storeId,
  storeSlug,
  onUpdateQuantity,
  onRemoveItem,
  onCheckout,
  storeWhatsapp,
}: CartSidebarProps) => {
  const [deliveryOption, setDeliveryOption] = useState<"delivery" | "pickup">("delivery");
  const [customerType, setCustomerType] = useState<"individual" | "business">("individual");
  const [couponCode, setCouponCode] = useState("");
  const [appliedDiscount, setAppliedDiscount] = useState(0);
  const [appliedCouponCode, setAppliedCouponCode] = useState<string | undefined>();
  
  // Customer form state
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerDocument, setCustomerDocument] = useState("");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [deliveryZipCode, setDeliveryZipCode] = useState("");

  const { customer, isAuthenticated } = useCustomerAuth();
  const { defaultAddress } = useCustomerAddresses();

  // Pre-fill form if customer is authenticated
  useEffect(() => {
    if (isAuthenticated && customer) {
      setCustomerName(customer.name);
      setCustomerPhone(customer.phone);
    }
  }, [isAuthenticated, customer]);

  // Pre-fill default address if available
  useEffect(() => {
    if (defaultAddress && !deliveryAddress) {
      const fullAddress = [
        defaultAddress.street,
        defaultAddress.number && `nº ${defaultAddress.number}`,
        defaultAddress.complement,
        defaultAddress.neighborhood,
        `${defaultAddress.city}/${defaultAddress.state}`,
      ]
        .filter(Boolean)
        .join(", ");
      
      setDeliveryAddress(fullAddress);
      setDeliveryZipCode(defaultAddress.zip_code);
    }
  }, [defaultAddress, deliveryAddress]);

  // Fetch store settings for minimum order
  const { data: store } = useQuery({
    queryKey: ['store-settings', storeId],
    enabled: !!storeId,
    queryFn: async () => {
      const { data } = await supabase
        .from('stores')
        .select('minimum_order_enabled, minimum_order_value')
        .eq('id', storeId!)
        .single();
      return data;
    },
  });

  // Check if store has delivery configurations
  const { data: hasDeliveryConfig } = useQuery({
    queryKey: ['delivery-config', storeId],
    enabled: !!storeId,
    queryFn: async () => {
      // Check for delivery zones
      const { data: zones } = await supabase
        .from('delivery_zones')
        .select('id')
        .eq('store_id', storeId!)
        .limit(1);
      
      // Check for city fees
      const { data: cities } = await supabase
        .from('city_delivery_fees')
        .select('id')
        .eq('store_id', storeId!)
        .limit(1);
      
      return (zones && zones.length > 0) || (cities && cities.length > 0);
    },
  });

  const subtotal = items.reduce((sum, item) => {
    if (!item.product || typeof item.product.current_price !== 'number') {
      console.warn('CartSidebar: Item inválido no cálculo:', item);
      return sum;
    }
    return sum + item.product.current_price * item.quantity;
  }, 0);
  
  // Only calculate shipping if there are delivery configurations
  const shippingFee = deliveryOption === "delivery" 
    ? (hasDeliveryConfig ? 15.0 : null) // null means "A combinar"
    : 0;
  
  const total = subtotal + (shippingFee || 0) - appliedDiscount;

  const checkoutSchema = z.object({
    customer_name: z.string()
      .trim()
      .min(3, "Nome deve ter no mínimo 3 caracteres")
      .max(100, "Nome muito longo")
      .regex(/^[a-zA-ZÀ-ÿ\s]+$/, "Nome deve conter apenas letras"),
    
    customer_phone: z.string()
      .trim()
      .regex(/^[\d\s\(\)\-]+$/, "Telefone inválido")
      .transform(s => s.replace(/\D/g, ''))
      .refine(s => s.length === 10 || s.length === 11, "Telefone deve ter 10 ou 11 dígitos"),
    
    customer_document: z.string()
      .trim()
      .transform(s => s.replace(/\D/g, ''))
      .refine(s => s.length === 0 || s.length === 11 || s.length === 14, "CPF deve ter 11 dígitos, CNPJ 14 dígitos")
      .optional(),
    
    delivery_address: z.string()
      .trim()
      .min(10, "Endereço muito curto")
      .max(500, "Endereço muito longo")
      .optional(),
    
    delivery_zip_code: z.string()
      .trim()
      .regex(/^\d{5}-?\d{3}$/, "CEP inválido")
      .optional()
  });

  const handleApplyCoupon = async () => {
    if (!couponCode.trim()) {
      toast.error("Digite um código de cupom");
      return;
    }

    const { data: coupon, error } = await supabase
      .from("discount_coupons")
      .select("*")
      .eq("code", couponCode.toUpperCase())
      .eq("is_active", true)
      .maybeSingle();

    if (error || !coupon) {
      toast.error("Cupom inválido ou expirado");
      return;
    }

    // Calculate discount
    let discount = 0;
    if (coupon.discount_type === "fixed") {
      discount = Number(coupon.discount_value);
    } else if (coupon.discount_type === "percentage") {
      discount = (subtotal * Number(coupon.discount_value)) / 100;
    }

    setAppliedDiscount(discount);
    setAppliedCouponCode(coupon.code);
    toast.success(`Cupom aplicado! Desconto: R$ ${discount.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`);
  };

  const handleAddressSelect = (address: { zip_code: string; full_address: string }) => {
    setDeliveryZipCode(address.zip_code);
    setDeliveryAddress(address.full_address);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    
    if (!storeId) {
      toast.error("Erro: loja não identificada");
      return;
    }

    // Validar quantidade mínima por produto
    const itemsWithInsufficientQty = items.filter(item => {
      const minQty = item.product.minimum_order_quantity || 1;
      return item.quantity < minQty;
    });

    if (itemsWithInsufficientQty.length > 0) {
      const productNames = itemsWithInsufficientQty.map(item => {
        const minQty = item.product.minimum_order_quantity || 1;
        return `${item.product.name} (mín: ${minQty} unidades)`;
      }).join(", ");
      
      toast.error(
        `Quantidade mínima não atingida para: ${productNames}`
      );
      return;
    }

    // Validar pedido mínimo (valor total)
    if ((store as any)?.minimum_order_enabled && (store as any)?.minimum_order_value) {
      const minValue = (store as any).minimum_order_value;
      if (subtotal < minValue) {
        toast.error(
          `Valor mínimo de compra: R$ ${minValue.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}. Adicione mais R$ ${(minValue - subtotal).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ao carrinho.`
        );
        return;
      }
    }
    
    const rawData = {
      customer_name: customerName,
      customer_phone: customerPhone,
      customer_document: customerDocument,
      delivery_address: deliveryOption === "delivery" ? deliveryAddress : undefined,
      delivery_zip_code: deliveryOption === "delivery" ? deliveryZipCode : undefined,
    };

    // Validate input
    const result = checkoutSchema.safeParse(rawData);
    
    if (!result.success) {
      const firstError = result.error.issues[0].message;
      toast.error(firstError);
      return;
    }

    toast.loading("Processando pedido...");

    try {
      // Preparar itens para a RPC
      const itemsPayload = items.map(item => ({
        product_id: item.product.id,
        product_name: item.product.name,
        quantity: item.quantity,
        unit_price: item.product.current_price,
        total_price: item.product.current_price * item.quantity,
      }));

      // Chamar função RPC para criar pedido (transacional e seguro)
      const { data, error } = await supabase.rpc('create_order', {
        p_store_id: storeId,
        p_customer_type: customerType,
        p_delivery_option: deliveryOption,
        p_customer_name: result.data.customer_name,
        p_customer_phone: result.data.customer_phone,
        p_customer_document: result.data.customer_document,
        p_delivery_address: deliveryOption === "delivery" ? result.data.delivery_address : null,
        p_delivery_zip_code: deliveryOption === "delivery" ? result.data.delivery_zip_code : null,
        p_subtotal: subtotal,
        p_shipping_fee: shippingFee || 0, // 0 quando "A combinar"
        p_discount_amount: appliedDiscount,
        p_coupon_code: appliedCouponCode || null,
        p_total_amount: total,
        p_items: itemsPayload
      });

      if (error) throw error;

      toast.dismiss();
      toast.success("Pedido criado com sucesso!");

      // Preparar dados para o callback
      const checkoutData = {
        ...result.data,
        customer_type: customerType,
        delivery_option: deliveryOption,
        delivery_address: deliveryOption === "delivery" ? result.data.delivery_address : null,
        delivery_zip_code: deliveryOption === "delivery" ? result.data.delivery_zip_code : null,
        subtotal,
        shipping_fee: shippingFee,
        discount_amount: appliedDiscount,
        coupon_code: appliedCouponCode || null,
        total_amount: total,
        items: itemsPayload,
        order_number: data[0].order_number,
        order_id: data[0].order_id
      };

      onCheckout(checkoutData);

    } catch (error: any) {
      toast.dismiss();
      console.error("Erro ao processar pedido:", error);
      
      // Mostrar mensagem específica se for erro de estoque
      if (error.message?.includes('Estoque insuficiente')) {
        toast.error(error.message);
      } else {
        toast.error("Erro ao processar pedido. Tente novamente.");
      }
    }
  };

  if (items.length === 0) {
    return (
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent className="w-full sm:max-w-lg overflow-y-auto">
          <SheetHeader>
            <SheetTitle>Carrinho de Compras</SheetTitle>
          </SheetHeader>
          <div className="flex flex-col items-center justify-center h-[70vh] gap-4">
            <ShoppingBag className="h-16 w-16 text-muted-foreground" />
            <p className="text-muted-foreground">Seu carrinho está vazio</p>
          </div>
        </SheetContent>
      </Sheet>
    );
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-lg overflow-y-auto">
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-green-500 via-emerald-500 to-teal-500" />
        <SheetHeader>
          <SheetTitle className="text-xl">Carrinho de Compras</SheetTitle>
        </SheetHeader>

        <div className="space-y-6 py-6">
          <div className="space-y-4">
            {items.map((item) => {
              if (!item.product || typeof item.product.current_price !== 'number') {
                console.error('CartSidebar: Item inválido', item);
                return null;
              }

              const itemPrice = item.product.current_price;
              const minQty = item.product.minimum_order_quantity || 1;
              const hasInsufficientQty = item.quantity < minQty;
              
              const variantId = item.variant?.id || null;
              const itemImage = item.variant?.image_url || item.product.product_images?.[0]?.image_url;
              const priceAdjustment = item.variant?.price_adjustment || 0;
              const displayPrice = itemPrice + priceAdjustment;
              
              return (
                <div key={`${item.product.id}-${variantId || 'no-variant'}`} className={`flex gap-4 p-4 bg-white rounded-lg border-2 transition-colors ${hasInsufficientQty ? 'border-orange-400 bg-orange-50/30' : 'border-slate-100 hover:border-slate-200'}`}>
                  <div className="w-20 h-20 rounded-md overflow-hidden bg-muted flex-shrink-0">
                    {itemImage ? (
                      <img
                        src={itemImage}
                        alt={item.product.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="font-semibold text-sm line-clamp-2">{item.product.name}</h4>
                    {item.variant && (
                      <p className="text-xs text-muted-foreground">{item.variant.variant_name}</p>
                    )}
                    <p className="text-sm font-bold mt-1">R$ {displayPrice.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
                    
                    {hasInsufficientQty && (
                      <p className="text-xs text-orange-600 font-medium mt-1">
                        ⚠️ Mín: {minQty} {minQty === 1 ? 'unidade' : 'unidades'}
                      </p>
                    )}
                    
                    <div className="flex items-center gap-2 mt-2">
                      <Button
                        variant="outline"
                        size="icon"
                        className="h-7 w-7"
                        onClick={() => {
                          if (item.quantity <= 1) {
                            onRemoveItem(item.product.id, variantId);
                          } else {
                            onUpdateQuantity(item.product.id, item.quantity - 1, variantId);
                          }
                        }}
                      >
                        <Minus className="h-3 w-3" />
                      </Button>
                      <span className="text-sm w-8 text-center">{item.quantity}</span>
                      <Button
                        variant="outline"
                        size="icon"
                        className="h-7 w-7"
                        onClick={() => onUpdateQuantity(item.product.id, item.quantity + 1, variantId)}
                      >
                        <Plus className="h-3 w-3" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 ml-auto"
                        onClick={() => onRemoveItem(item.product.id, variantId)}
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <Separator />

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Banner de login se não autenticado */}
            {!isAuthenticated && (
              <Alert className="bg-blue-50 border-blue-200">
                <Info className="h-4 w-4 text-blue-600" />
                <AlertDescription className="text-sm">
                  <p className="text-blue-900 mb-2">
                    ℹ️ Já tem cadastro?
                  </p>
                  <Link to="/cliente/auth">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="border-blue-400 text-blue-700 hover:bg-blue-100"
                    >
                      Entrar agora para preencher automaticamente
                    </Button>
                  </Link>
                </AlertDescription>
              </Alert>
            )}

            <div className="space-y-2">
              <Label>Cupom de Desconto</Label>
              <div className="flex gap-2">
                <Input
                  placeholder="Código do cupom"
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                />
                <Button type="button" variant="outline" onClick={handleApplyCoupon}>
                  Aplicar
                </Button>
              </div>
            </div>

            <div className="space-y-2">
              <Label>Forma de Entrega</Label>
              <Select value={deliveryOption} onValueChange={(v: any) => setDeliveryOption(v)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="delivery">Entrega no endereço</SelectItem>
                  <SelectItem value="pickup">Retirar na loja</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Tipo de Cliente</Label>
              <Select value={customerType} onValueChange={(v: any) => setCustomerType(v)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="individual">Pessoa Física</SelectItem>
                  <SelectItem value="business">Pessoa Jurídica</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="customer_name">Nome Completo *</Label>
              <Input 
                id="customer_name" 
                name="customer_name" 
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                required 
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="customer_phone">Telefone *</Label>
              <Input 
                id="customer_phone" 
                name="customer_phone" 
                type="tel"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                required 
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="customer_document">
                {customerType === "individual" ? "CPF" : "CNPJ"} (opcional)
              </Label>
              <Input 
                id="customer_document" 
                name="customer_document"
                value={customerDocument}
                onChange={(e) => setCustomerDocument(e.target.value)}
              />
            </div>

            {deliveryOption === "delivery" && (
              <div className="space-y-3">
                <Label>Endereço de Entrega *</Label>
                <AddressSelector
                  onAddressSelect={handleAddressSelect}
                  selectedZipCode={deliveryZipCode}
                  selectedAddress={deliveryAddress}
                />
                
                {/* Show selected address details for editing */}
                {deliveryAddress && (
                  <div className="space-y-2 pt-2 border-t">
                    <div className="space-y-2">
                      <Label htmlFor="delivery_zip_code" className="text-xs">CEP</Label>
                      <Input 
                        id="delivery_zip_code" 
                        name="delivery_zip_code"
                        value={deliveryZipCode}
                        onChange={(e) => setDeliveryZipCode(e.target.value)}
                        required 
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="delivery_address" className="text-xs">Endereço Completo</Label>
                      <Input 
                        id="delivery_address" 
                        name="delivery_address"
                        value={deliveryAddress}
                        onChange={(e) => setDeliveryAddress(e.target.value)}
                        required 
                      />
                    </div>
                  </div>
                )}
              </div>
            )}

            <Separator />

            <div className="space-y-3 border-t-2 border-slate-200 pt-4">
              <div className="flex justify-between text-sm">
                <span className="text-slate-600">Subtotal</span>
                <span className="font-semibold">R$ {subtotal.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-slate-600">Frete</span>
                {shippingFee === null ? (
                  <span className="font-semibold text-orange-600">A combinar</span>
                ) : (
                  <span className="font-semibold text-green-600">R$ {shippingFee.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                )}
              </div>
              {shippingFee === null && deliveryOption === "delivery" && (
                <div className="text-xs text-orange-600 bg-orange-50 border border-orange-200 rounded p-2">
                  ℹ️ O valor do frete será combinado após a confirmação do pedido
                </div>
              )}
              {appliedDiscount > 0 && (
                <div className="flex justify-between text-sm">
                  <span className="text-slate-600">Desconto</span>
                  <span className="font-semibold text-red-500">- R$ {appliedDiscount.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                </div>
              )}
              <div className="flex justify-between text-lg pt-2 border-t-2 border-slate-200">
                <span className="font-bold text-slate-900">Total</span>
                {shippingFee === null ? (
                  <span className="font-bold text-orange-600 text-xl">A combinar</span>
                ) : (
                  <span className="font-bold text-green-600 text-2xl">R$ {total.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                )}
              </div>
            </div>

            {store?.minimum_order_enabled && store?.minimum_order_value && (
              <div className="w-full text-sm text-center py-2">
                {subtotal >= store.minimum_order_value ? (
                  <p className="text-green-600 font-medium">✓ Pedido mínimo atingido</p>
                ) : (
                  <p className="text-orange-600 font-medium bg-orange-50 border border-orange-200 rounded p-2">
                    Faltam R$ {(store.minimum_order_value - subtotal).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} para atingir o pedido mínimo de R$ {store.minimum_order_value.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </p>
                )}
              </div>
            )}

            <Button
              type="submit" 
              className="w-full h-14 text-lg font-bold bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 shadow-xl hover:shadow-2xl transition-all duration-300 hover:-translate-y-1"
              size="lg"
            >
              <ShoppingBag className="mr-2 h-6 w-6" />
              Finalizar Compra
            </Button>
          </form>
        </div>
      </SheetContent>
    </Sheet>
  );
};
