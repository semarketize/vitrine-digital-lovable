import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { ShoppingBag, Info, Clock, AlertTriangle, Loader2, Sparkles } from "lucide-react";
import { useState, useEffect, useRef, useCallback } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";
import { useCustomerAuth } from "@/hooks/useCustomerAuth";
import { useCart } from "@/contexts/CartContext";
import { useCustomerAddresses } from "@/hooks/useCustomerAddresses";
import { useStockReservation } from "@/hooks/useStockReservation";
import { Link, useLocation } from "react-router-dom";
import { calculateShipping, ShippingResult } from "@/lib/shipping";
import { AddressSelector } from "./AddressSelector";
import { CartItem } from "@/contexts/CartContext";
import { CartItemCard, formatVariantAttributes, formatVariantAddons } from "./CartItemCard";
import { FreeShippingProgress } from "./FreeShippingProgress";
import { OrderBumpCarousel } from "./OrderBumpCarousel";
import { PaymentMethodSelector } from "./PaymentMethodSelector";
import { PaymentMethodType, calculatePaymentDiscount, parsePaymentMethods, hasExplicitPaymentConfig } from "@/lib/paymentMethods";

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

// Generate or retrieve session ID for abandoned cart tracking
const getSessionId = () => {
  let sessionId = sessionStorage.getItem('cart_session_id');
  if (!sessionId) {
    sessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    sessionStorage.setItem('cart_session_id', sessionId);
  }
  return sessionId;
};

// Rate limiting for abandoned cart saves - prevents abuse
const CART_RATE_LIMIT_MS = 5000; // 5 seconds between saves
const canSaveAbandonedCart = (): boolean => {
  const sessionId = getSessionId();
  const rateLimitKey = `cart_rate_${sessionId}`;
  const lastSave = localStorage.getItem(rateLimitKey);
  
  if (lastSave && Date.now() - parseInt(lastSave) < CART_RATE_LIMIT_MS) {
    return false;
  }
  
  localStorage.setItem(rateLimitKey, Date.now().toString());
  return true;
};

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
  const location = useLocation();
  const [deliveryOption, setDeliveryOption] = useState<"delivery" | "pickup">("delivery");
  const [customerType, setCustomerType] = useState<"individual" | "business">("individual");
  const [couponCode, setCouponCode] = useState("");
  const [appliedDiscount, setAppliedDiscount] = useState(0);
  const [appliedCouponCode, setAppliedCouponCode] = useState<string | undefined>();
  
  // Payment method state
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<PaymentMethodType | null>(null);
  const [paymentDiscount, setPaymentDiscount] = useState(0);
  
  // Customer form state
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerDocument, setCustomerDocument] = useState("");
  
  // Detailed address state
  const [deliveryZipCode, setDeliveryZipCode] = useState("");
  const [deliveryStreet, setDeliveryStreet] = useState("");
  const [deliveryNumber, setDeliveryNumber] = useState("");
  const [deliveryComplement, setDeliveryComplement] = useState("");
  const [deliveryNeighborhood, setDeliveryNeighborhood] = useState("");
  const [deliveryCity, setDeliveryCity] = useState("");
  const [deliveryState, setDeliveryState] = useState("");

  // Dynamic shipping calculation state
  const [shippingResult, setShippingResult] = useState<ShippingResult | null>(null);
  const [isCalculatingShipping, setIsCalculatingShipping] = useState(false);

  // Abandoned cart tracking
  const abandonedCartIdRef = useRef<string | null>(null);
  const lastSavedDataRef = useRef<string>("");

  const { customer, isAuthenticated } = useCustomerAuth();
  const { addToCart } = useCart();
  const { defaultAddress } = useCustomerAddresses();
  const { 
    isReserving, 
    reservationError, 
    reservationExpiresAt,
    timeRemaining, 
    reserveStock, 
    releaseReservation,
    completeReservation,
    getSessionId: getStockSessionId 
  } = useStockReservation();

  // Track if stock has been reserved for current items
  const [stockReserved, setStockReserved] = useState(false);
  const lastReservedItemsRef = useRef<string>("");

  // Customer lookup state
  const [isLookingUp, setIsLookingUp] = useState(false);
  const [customerAutoFilled, setCustomerAutoFilled] = useState(false);
  const manuallyEditedFieldsRef = useRef<Set<string>>(new Set());
  const lastLookedUpPhoneRef = useRef<string>("");

  // Calculate cart total for abandoned cart tracking
  const cartTotal = items.reduce((sum, item) => {
    if (!item.product || typeof item.product.current_price !== 'number') return sum;
    const priceAdjustment = item.variant?.price_adjustment || 0;
    return sum + (item.product.current_price + priceAdjustment) * item.quantity;
  }, 0);

  // Save abandoned cart data with rate limiting to prevent abuse
  const saveAbandonedCart = useCallback(async (checkoutStep: string) => {
    if (!storeId || items.length === 0) return;
    
    // Rate limiting check - skip save if too frequent
    if (!canSaveAbandonedCart()) return;

    const sessionId = getSessionId();
    const cartItems = items.map(item => ({
      product_id: item.product.id,
      product_name: item.product.name,
      variant_id: item.variant?.id || null,
      variant_name: item.variant?.variant_name || null,
      variant_sku: item.variant?.sku || null,
      variant_attributes: item.variant?.attributes || null,
      quantity: item.quantity,
      unit_price: item.product.current_price + (item.variant?.price_adjustment || 0),
      image_url: item.variant?.image_url || item.product.product_images?.[0]?.image_url || null,
    }));

    // Create a hash of the data to avoid unnecessary updates
    const dataHash = JSON.stringify({
      cartItems,
      cartTotal,
      customerName,
      customerPhone,
      checkoutStep,
    });

    // Skip if data hasn't changed
    if (dataHash === lastSavedDataRef.current) return;
    lastSavedDataRef.current = dataHash;

    try {
      if (abandonedCartIdRef.current) {
        // Update existing abandoned cart
        await supabase
          .from('abandoned_carts')
          .update({
            cart_items: cartItems,
            cart_total: cartTotal,
            customer_name: customerName || null,
            customer_phone: customerPhone || null,
            checkout_step: checkoutStep,
            updated_at: new Date().toISOString(),
          })
          .eq('id', abandonedCartIdRef.current);
      } else {
        // Create new abandoned cart with client-generated UUID
        const cartId = crypto.randomUUID();
        const { error } = await supabase
          .from('abandoned_carts')
          .insert({
            id: cartId,
            store_id: storeId,
            session_id: sessionId,
            cart_items: cartItems,
            cart_total: cartTotal,
            customer_name: customerName || null,
            customer_phone: customerPhone || null,
            checkout_step: checkoutStep,
          });

        if (!error) {
          abandonedCartIdRef.current = cartId;
        }
      }
    } catch (error) {
      console.error('Error saving abandoned cart:', error);
      // Erro silencioso para o usuário - não impacta a experiência de compra
    }
  }, [storeId, items, cartTotal, customerName, customerPhone]);

  // Mark abandoned cart as recovered when order is placed
  const markCartAsRecovered = useCallback(async (orderId: string) => {
    if (!abandonedCartIdRef.current) return;

    try {
      await supabase
        .from('abandoned_carts')
        .update({
          recovered_at: new Date().toISOString(),
          order_id: orderId,
        })
        .eq('id', abandonedCartIdRef.current);
      
      // Clear the ref after recovery
      abandonedCartIdRef.current = null;
      lastSavedDataRef.current = "";
    } catch (error) {
      console.error('Error marking cart as recovered:', error);
      // Erro silencioso - não impacta a finalização do pedido
    }
  }, []);

  // Track cart open
  useEffect(() => {
    if (open && items.length > 0 && storeId) {
      saveAbandonedCart('cart_open');
    }
  }, [open, items.length, storeId, saveAbandonedCart]);

  // Reserve stock when cart opens with items
  useEffect(() => {
    if (!open || items.length === 0 || !storeId) {
      setStockReserved(false);
      return;
    }

    // Create a hash of current items to detect changes
    const itemsHash = JSON.stringify(items.map(i => ({
      pid: i.product.id,
      vid: i.variant?.id,
      qty: i.quantity
    })));

    // Only reserve if items changed
    if (itemsHash === lastReservedItemsRef.current && stockReserved) {
      return;
    }

    const doReserve = async () => {
      const result = await reserveStock(items, storeId);
      if (result.success) {
        setStockReserved(true);
        lastReservedItemsRef.current = itemsHash;
      } else {
        setStockReserved(false);
        // Only show toast for actual stock issues
        if (result.message.includes('Estoque insuficiente')) {
          toast.error(result.message);
        }
      }
    };

    doReserve();
  }, [open, items, storeId, reserveStock, stockReserved]);

  // Release reservation when cart closes without completing order
  useEffect(() => {
    if (!open && stockReserved && storeId) {
      // Don't immediately release - give user time to come back
      const timeout = setTimeout(() => {
        releaseReservation(storeId);
        setStockReserved(false);
        lastReservedItemsRef.current = "";
      }, 60000); // 1 minute grace period

      return () => clearTimeout(timeout);
    }
  }, [open, stockReserved, storeId, releaseReservation]);

  // Track form changes (debounced)
  useEffect(() => {
    if (!open || items.length === 0) return;

    const hasFormData = customerName.trim() || customerPhone.trim();
    if (hasFormData) {
      const timeoutId = setTimeout(() => {
        const step = customerName && customerPhone ? 'form_partial' : 'form_started';
        saveAbandonedCart(step);
      }, 1000); // Debounce 1 second

      return () => clearTimeout(timeoutId);
    }
  }, [open, customerName, customerPhone, items.length, saveAbandonedCart]);

  // Pre-fill form if customer is authenticated
  useEffect(() => {
    if (isAuthenticated && customer) {
      setCustomerName(customer.name);
      setCustomerPhone(customer.phone);
    }
  }, [isAuthenticated, customer]);

  // Pre-fill default address if available
  useEffect(() => {
    if (defaultAddress && !deliveryStreet) {
      setDeliveryZipCode(defaultAddress.zip_code);
      setDeliveryStreet(defaultAddress.street);
      setDeliveryNumber(defaultAddress.number || "");
      setDeliveryComplement(defaultAddress.complement || "");
      setDeliveryNeighborhood(defaultAddress.neighborhood);
      setDeliveryCity(defaultAddress.city);
      setDeliveryState(defaultAddress.state);
    }
  }, [defaultAddress, deliveryStreet]);

  // Auto-fill customer data by phone number lookup
  useEffect(() => {
    if (isAuthenticated) return; // Skip for logged-in users (already pre-filled)
    
    const cleanPhone = customerPhone.replace(/\D/g, "");
    if (cleanPhone.length < 10 || cleanPhone.length > 11) return;
    if (cleanPhone === lastLookedUpPhoneRef.current) return;

    const timeoutId = setTimeout(async () => {
      lastLookedUpPhoneRef.current = cleanPhone;
      setIsLookingUp(true);
      try {
        const { data, error } = await supabase.functions.invoke("lookup-customer", {
          body: { phone: cleanPhone, store_id: storeId },
        });
        
        if (!error && data?.found) {
          const edited = manuallyEditedFieldsRef.current;
          if (data.name && !edited.has("name") && !customerName.trim()) {
            setCustomerName(data.name);
          }
          if (data.document && !edited.has("document") && !customerDocument.trim()) {
            setCustomerDocument(data.document);
          }
          // Only fill address if delivery is selected and no address yet
          if (data.zip_code && deliveryOption === "delivery" && !edited.has("address") && !deliveryStreet) {
            setDeliveryZipCode(data.zip_code);
            // The address string from orders is a full string, we store it as-is
            // The AddressSelector / CEP lookup will handle detailed fields
          }
          setCustomerAutoFilled(true);
          setTimeout(() => setCustomerAutoFilled(false), 5000);
        }
      } catch {
        // Silent fail - not critical
      } finally {
        setIsLookingUp(false);
      }
    }, 800);

    return () => clearTimeout(timeoutId);
  }, [customerPhone, isAuthenticated, customerName, customerDocument, deliveryOption, deliveryStreet]);

  // Fetch store settings for minimum order, blocked status, and free shipping threshold
  const { data: store } = useQuery({
    queryKey: ['store-settings', storeId],
    enabled: !!storeId,
    queryFn: async () => {
      const { data } = await supabase
        .from('stores')
        .select('minimum_order_enabled, minimum_order_value, is_blocked, free_shipping_threshold, payment_methods')
        .eq('id', storeId!)
        .maybeSingle();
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
    // Include variant price adjustment in subtotal calculation
    const priceAdjustment = item.variant?.price_adjustment || 0;
    return sum + (item.product.current_price + priceAdjustment) * item.quantity;
  }, 0);
  
  // Calculate shipping dynamically when CEP changes
  useEffect(() => {
    const calculateDynamicShipping = async () => {
      if (!storeId || deliveryOption !== 'delivery') {
        setShippingResult(null);
        return;
      }

      const cleanZip = deliveryZipCode.replace(/\D/g, '');
      if (cleanZip.length !== 8) {
        setShippingResult(null);
        return;
      }

      setIsCalculatingShipping(true);
      try {
        const result = await calculateShipping(storeId, cleanZip, subtotal);
        setShippingResult(result);
      } catch (error) {
        console.error('Erro ao calcular frete:', error);
        setShippingResult(null);
        toast.error("Erro ao calcular frete. Verifique o CEP e tente novamente.");
      } finally {
        setIsCalculatingShipping(false);
      }
    };

    // Debounce the shipping calculation
    const timeoutId = setTimeout(calculateDynamicShipping, 500);
    return () => clearTimeout(timeoutId);
  }, [storeId, deliveryZipCode, deliveryOption, subtotal]);

  // Determine shipping fee based on calculation result or fallback
  // Se não configurado (notConfigured) ou não calculado, mostrar "A combinar" (null)
  const shippingFee = deliveryOption === "pickup" 
    ? 0 
    : shippingResult?.success && !shippingResult.notConfigured
      ? shippingResult.fee 
      : null;
  
  // Total discount = coupon + payment method discount
  const totalDiscount = appliedDiscount + paymentDiscount;
  const total = subtotal + (shippingFee || 0) - totalDiscount;

  // Handle payment method change - memoized to prevent unnecessary re-renders
  const handlePaymentMethodChange = useCallback((method: PaymentMethodType, discount: number) => {
    setSelectedPaymentMethod(method);
    setPaymentDiscount(discount);
  }, []);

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

    if (!storeId) {
      toast.error("Loja não identificada");
      return;
    }

    // Build customer info for per-customer limit validation
    const customerInfo = {
      customerId: customer?.id,
      email: customer?.email,
      document: customerDocument || undefined,
    };

    // Importar e usar a função de validação centralizada
    const { validateCoupon } = await import("@/lib/coupons");
    const result = await validateCoupon(storeId, couponCode, subtotal, 'online', customerInfo);

    if (!result.valid) {
      toast.error(result.message);
      return;
    }

    setAppliedDiscount(result.discount);
    setAppliedCouponCode(result.coupon?.code);
    toast.success(result.message);
  };

  const handleAddressSelect = (address: { 
    zip_code: string; 
    street: string; 
    neighborhood: string; 
    city: string; 
    state: string; 
    number?: string; 
    complement?: string; 
  }) => {
    setDeliveryZipCode(address.zip_code);
    setDeliveryStreet(address.street);
    setDeliveryNeighborhood(address.neighborhood);
    setDeliveryCity(address.city);
    setDeliveryState(address.state);
    setDeliveryNumber(address.number || "");
    setDeliveryComplement(address.complement || "");
  };

  // Helper to build full address string
  const buildFullAddress = () => {
    return [
      deliveryStreet,
      deliveryNumber && `nº ${deliveryNumber}`,
      deliveryComplement,
      deliveryNeighborhood,
      `${deliveryCity}/${deliveryState}`,
    ]
      .filter(Boolean)
      .join(", ");
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    
    if (!storeId) {
      toast.error("Erro: loja não identificada");
      return;
    }

    // Verificar se a loja está bloqueada
    if ((store as any)?.is_blocked) {
      toast.error("Esta loja está temporariamente indisponível");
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
    
    const fullAddress = buildFullAddress();
    
    const rawData = {
      customer_name: customerName,
      customer_phone: customerPhone,
      customer_document: customerDocument,
      delivery_address: deliveryOption === "delivery" ? fullAddress : undefined,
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
      // Preparar itens para a RPC com suporte a variantes e adicionais
      // Helper to validate if variant_id is a valid UUID
      const isValidUUID = (id: string | null | undefined): boolean => {
        if (!id) return false;
        return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
      };
      
      const itemsPayload = items.map(item => {
        const priceAdjustment = item.variant?.price_adjustment || 0;
        const unitPrice = item.product.current_price + priceAdjustment;
        const variantAttributes = formatVariantAttributes(item.variant);
        const variantAddons = formatVariantAddons(item.variant);
        
        // Build product name with variants and addons
        let productName = item.product.name;
        if (item.variant?.variant_name) {
          productName += ` (${item.variant.variant_name})`;
        }
        if (variantAddons.length > 0) {
          const addonsStr = variantAddons.map(a => `${a.name}: ${a.values.join(', ')}`).join(' | ');
          productName += ` [${addonsStr}]`;
        }
        
        // Only send variant_id if it's a valid UUID (real variant from DB)
        // For new model variants with null/invalid IDs, send null
        const validVariantId = isValidUUID(item.variant?.id) ? item.variant?.id : null;
        
        return {
          product_id: item.product.id,
          product_name: productName,
          variant_id: validVariantId,
          variant_name: item.variant?.variant_name || null,
          variant_sku: item.variant?.sku || null,
          variant_attributes: variantAttributes || null,
          quantity: item.quantity,
          unit_price: unitPrice,
          total_price: unitPrice * item.quantity,
        };
      });

      // Get session ID for stock reservation
      const stockSessionId = getStockSessionId();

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
        p_shipping_fee: shippingFee || 0,
        p_discount_amount: appliedDiscount,
        p_coupon_code: appliedCouponCode || null,
        p_total_amount: total,
        p_items: itemsPayload,
        p_session_id: stockSessionId,
        p_payment_method: selectedPaymentMethod,
        p_payment_discount: paymentDiscount
      });

      if (error) throw error;

      toast.dismiss();
      toast.success("Pedido criado com sucesso!");

      // Complete stock reservation
      await completeReservation(storeId);
      setStockReserved(false);
      lastReservedItemsRef.current = "";

      // Mark abandoned cart as recovered
      if (data[0].order_id) {
        await markCartAsRecovered(data[0].order_id);
      }

      // Preparar dados para o callback com informações de variantes
      const checkoutData = {
        ...result.data,
        customer_type: customerType,
        delivery_option: deliveryOption,
        delivery_address: deliveryOption === "delivery" ? result.data.delivery_address : null,
        delivery_zip_code: deliveryOption === "delivery" ? result.data.delivery_zip_code : null,
        subtotal,
        shipping_fee: shippingFee,
        discount_amount: totalDiscount,
        coupon_code: appliedCouponCode || null,
        total_amount: total,
        items: itemsPayload,
        order_number: data[0].order_number,
        order_id: data[0].order_id,
        payment_method: selectedPaymentMethod,
        payment_discount: paymentDiscount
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

        <div className="space-y-4 sm:space-y-6 py-4 sm:py-6">
          {/* Free Shipping Progress */}
          <FreeShippingProgress
            subtotal={subtotal}
            threshold={(store as any)?.free_shipping_threshold}
            hasProductWithFreeShipping={items.some(item => item.product?.has_free_shipping === true)}
          />

          {/* Cart Items */}
          <div className="space-y-3 sm:space-y-4">
            {items.map((item) => (
              <CartItemCard
                key={`${item.product?.id}-${item.variant?.id || 'no-variant'}`}
                item={item}
                onUpdateQuantity={onUpdateQuantity}
                onRemoveItem={onRemoveItem}
              />
            ))}
          </div>

          {/* Order Bump - Cross-sell Section */}
          <OrderBumpCarousel
            storeId={storeId}
            items={items}
            onAddToCart={addToCart}
          />

          {/* Stock Reservation Timer */}
          {stockReserved && timeRemaining !== null && timeRemaining > 0 && (
            <Alert className="bg-amber-50 border-amber-200">
              <Clock className="h-4 w-4 text-amber-600" />
              <AlertDescription className="text-sm text-amber-800">
                <span className="font-medium">Produtos reservados por:</span>{" "}
                <span className="font-bold">
                  {Math.floor(timeRemaining / 60)}:{String(timeRemaining % 60).padStart(2, '0')}
                </span>
                <p className="text-xs mt-1 text-amber-600">
                  Complete seu pedido antes do tempo acabar para garantir os itens.
                </p>
              </AlertDescription>
            </Alert>
          )}

          {/* Reservation Error Alert */}
          {reservationError && (
            <Alert className="bg-gradient-to-r from-red-50 to-orange-50 border-red-300 animate-pulse">
              <AlertTriangle className="h-5 w-5 text-red-600" />
              <AlertDescription className="text-sm font-medium text-red-800">
                {reservationError}
              </AlertDescription>
            </Alert>
          )}

          <Separator />

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Banner de login se não autenticado */}
            {!isAuthenticated && (
              <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-lg p-4">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div className="flex items-start gap-2">
                    <Info className="h-5 w-5 text-blue-600 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="font-medium text-blue-900 text-sm">
                        Já tem cadastro?
                      </p>
                      <p className="text-xs text-blue-600">
                        Entre para preencher seus dados automaticamente
                      </p>
                    </div>
                  </div>
                  <Link 
                    to={`/cliente/auth?redirect=${encodeURIComponent(location.pathname + (location.search ? location.search + '&openCart=true' : '?openCart=true'))}`}
                    className="flex-shrink-0"
                  >
                    <Button
                      type="button"
                      size="sm"
                      className="w-full sm:w-auto bg-blue-600 hover:bg-blue-700 text-white"
                    >
                      Entrar
                    </Button>
                  </Link>
                </div>
              </div>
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
              <Label htmlFor="customer_phone">Telefone *</Label>
              <div className="relative">
                <Input 
                  id="customer_phone" 
                  name="customer_phone" 
                  type="tel"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  required 
                />
                {isLookingUp && (
                  <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin text-muted-foreground" />
                )}
              </div>
            </div>

            {customerAutoFilled && (
              <div className="flex items-center gap-2 text-xs text-primary bg-primary/10 px-3 py-2 rounded-md">
                <Sparkles className="h-3.5 w-3.5" />
                <span>Dados preenchidos com base na sua última compra</span>
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="customer_name">Nome Completo *</Label>
              <Input 
                id="customer_name" 
                name="customer_name" 
                value={customerName}
                onChange={(e) => {
                  setCustomerName(e.target.value);
                  manuallyEditedFieldsRef.current.add("name");
                }}
                required 
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="customer_document">
                {customerType === "individual" ? "CPF" : "CNPJ"}
              </Label>
              <Input 
                id="customer_document" 
                name="customer_document"
                value={customerDocument}
                onChange={(e) => {
                  setCustomerDocument(e.target.value);
                  manuallyEditedFieldsRef.current.add("document");
                }}
              />
            </div>

            {deliveryOption === "delivery" && (
              <div className="space-y-3">
                <Label>Endereço de Entrega *</Label>
                <AddressSelector
                  onAddressSelect={handleAddressSelect}
                  selectedZipCode={deliveryZipCode}
                  selectedAddress={deliveryStreet ? buildFullAddress() : undefined}
                />
                
                {/* Show selected address details for editing */}
                {deliveryStreet && (
                  <div className="space-y-3 pt-3 border-t">
                    <div className="space-y-2">
                      <Label htmlFor="delivery_zip_code" className="text-xs">CEP</Label>
                      <Input 
                        id="delivery_zip_code" 
                        name="delivery_zip_code"
                        value={deliveryZipCode}
                        onChange={(e) => setDeliveryZipCode(e.target.value)}
                        required 
                      />
                      {deliveryZipCode && deliveryZipCode.replace(/\D/g, '').length < 8 && (
                        <p className="text-xs text-muted-foreground">
                          Digite o CEP completo (8 dígitos) para calcular o frete
                        </p>
                      )}
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="delivery_street" className="text-xs">Rua / Logradouro *</Label>
                      <Input 
                        id="delivery_street" 
                        name="delivery_street"
                        value={deliveryStreet}
                        onChange={(e) => setDeliveryStreet(e.target.value)}
                        required 
                      />
                    </div>
                    
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-2">
                        <Label htmlFor="delivery_number" className="text-xs">Número *</Label>
                        <Input 
                          id="delivery_number" 
                          name="delivery_number"
                          placeholder="Ex: 123"
                          value={deliveryNumber}
                          onChange={(e) => setDeliveryNumber(e.target.value)}
                          required 
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="delivery_complement" className="text-xs">Complemento</Label>
                        <Input 
                          id="delivery_complement" 
                          name="delivery_complement"
                          placeholder="Apto, Bloco..."
                          value={deliveryComplement}
                          onChange={(e) => setDeliveryComplement(e.target.value)}
                        />
                      </div>
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="delivery_neighborhood" className="text-xs">Bairro *</Label>
                      <Input 
                        id="delivery_neighborhood" 
                        name="delivery_neighborhood"
                        value={deliveryNeighborhood}
                        onChange={(e) => setDeliveryNeighborhood(e.target.value)}
                        required 
                      />
                    </div>
                    
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-2">
                        <Label htmlFor="delivery_city" className="text-xs">Cidade *</Label>
                        <Input 
                          id="delivery_city" 
                          name="delivery_city"
                          value={deliveryCity}
                          onChange={(e) => setDeliveryCity(e.target.value)}
                          required 
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="delivery_state" className="text-xs">Estado *</Label>
                        <Input 
                          id="delivery_state" 
                          name="delivery_state"
                          value={deliveryState}
                          onChange={(e) => setDeliveryState(e.target.value)}
                          maxLength={2}
                          required 
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Payment Method Selector - Only show if store has explicit payment configuration */}
            {hasExplicitPaymentConfig((store as any)?.payment_methods) && (
              <PaymentMethodSelector
                paymentConfig={(store as any).payment_methods}
                subtotal={subtotal}
                selectedMethod={selectedPaymentMethod}
                onMethodChange={handlePaymentMethodChange}
              />
            )}

            <div className="space-y-3 border-t-2 border-slate-200 pt-4">
              <div className="flex justify-between text-sm">
                <span className="text-slate-600">Subtotal</span>
                <span className="font-semibold">R$ {subtotal.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-slate-600">Frete</span>
                {isCalculatingShipping ? (
                  <span className="flex items-center gap-1 text-muted-foreground">
                    <Loader2 className="h-3 w-3 animate-spin" />
                    Calculando...
                  </span>
                ) : shippingFee === null ? (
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
                  <span className="text-slate-600">Desconto (cupom)</span>
                  <span className="font-semibold text-red-500">- R$ {appliedDiscount.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                </div>
              )}
              {paymentDiscount > 0 && (
                <div className="flex justify-between text-sm">
                  <span className="text-slate-600">Desconto ({selectedPaymentMethod?.toUpperCase()})</span>
                  <span className="font-semibold text-green-600">- R$ {paymentDiscount.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                </div>
              )}
              <div className="flex justify-between text-lg pt-2 border-t-2 border-slate-200">
                <span className="font-bold text-slate-900">Total</span>
                {shippingFee === null && deliveryOption === "delivery" ? (
                  <div className="text-right">
                    <span className="font-bold text-slate-900 text-xl">
                      R$ {(subtotal - appliedDiscount).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                    <span className="text-orange-600 text-sm font-medium ml-1">
                      + Frete
                    </span>
                  </div>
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
              className="w-full h-14 text-lg font-bold bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 shadow-xl hover:shadow-2xl transition-all duration-300 hover:-translate-y-1 disabled:opacity-50 disabled:cursor-not-allowed"
              size="lg"
              disabled={isReserving || !!reservationError || isCalculatingShipping}
            >
              {isReserving ? (
                <>
                  <Clock className="mr-2 h-6 w-6 animate-spin" />
                  Verificando estoque...
                </>
              ) : (
                <>
                  <ShoppingBag className="mr-2 h-6 w-6" />
                  Finalizar Compra
                </>
              )}
            </Button>
          </form>
        </div>
      </SheetContent>
    </Sheet>
  );
};
