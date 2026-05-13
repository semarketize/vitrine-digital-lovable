import { useState, useMemo, useCallback, useEffect, useRef } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Plus, Trash2, Tag, Check, X, Loader2, ShoppingBag, User, Package, Receipt, ChevronDown, ChevronUp, UserCheck } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { validateCoupon } from "@/lib/coupons";
import { z } from "zod";
import { formatCurrency } from "@/lib/utils";
import { OrderProductVariantSelector } from "./OrderProductVariantSelector";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { useDebounce } from "@/hooks/useDebounce";
import { Badge } from "@/components/ui/badge";

// Schema de validação Zod
const orderSchema = z.object({
  name: z.string().trim().min(2, "Nome deve ter no mínimo 2 caracteres").max(100, "Nome deve ter no máximo 100 caracteres"),
  phone: z.string().trim().min(10, "Telefone deve ter no mínimo 10 dígitos").max(20, "Telefone inválido").regex(/^[\d\s()+-]+$/, "Telefone contém caracteres inválidos"),
  document: z.string().max(20, "Documento muito longo").optional().or(z.literal("")),
  address: z.string().max(500, "Endereço muito longo").optional().or(z.literal("")),
  zip_code: z.string().max(10, "CEP inválido").optional().or(z.literal("")),
});

interface CreateOrderDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  storeId?: string;
  onSuccess: () => void;
}

interface OrderItem {
  product_id: string;
  quantity: number;
  selectedVariants: Record<string, string | string[]>;
  selectedAddons: Record<string, string[]>;
  priceAdjustment: number;
  variantName: string;
  variantId: string | null;
  isExpanded: boolean;
}

interface CouponState {
  code: string;
  isValid: boolean | null;
  isValidating: boolean;
  discountAmount: number;
  message: string;
}

export const CreateOrderDialog = ({ open, onOpenChange, storeId, onSuccess }: CreateOrderDialogProps) => {
  const [items, setItems] = useState<OrderItem[]>([]);
  const [customerData, setCustomerData] = useState<any>({
    delivery_option: "pickup",
    type: "individual"
  });
  const [isCreating, setIsCreating] = useState(false);
  const [coupon, setCoupon] = useState<CouponState>({
    code: "",
    isValid: null,
    isValidating: false,
    discountAmount: 0,
    message: ""
  });
  const [isLookingUp, setIsLookingUp] = useState(false);
  const [dataSuggested, setDataSuggested] = useState(false);
  const manuallyEdited = useRef<Set<string>>(new Set());

  // Debounce phone for customer lookup
  const rawPhone = customerData.phone || "";
  const normalizedPhone = rawPhone.replace(/\D/g, "");
  const debouncedPhone = useDebounce(normalizedPhone, 500);

  // Auto-fill customer data when phone matches
  useEffect(() => {
    if (!debouncedPhone || debouncedPhone.length < 10 || debouncedPhone.length > 11) return;
    
    const lookup = async () => {
      setIsLookingUp(true);
      try {
        const { data, error } = await supabase.functions.invoke('lookup-customer', {
          body: { phone: debouncedPhone, store_id: storeId }
        });
        
        if (error || !data?.found) return;

        setCustomerData((prev: any) => {
          const updated = { ...prev };
          if (data.name && !prev.name && !manuallyEdited.current.has('name')) updated.name = data.name;
          if (data.document && !prev.document && !manuallyEdited.current.has('document')) updated.document = data.document;
          if (data.address && !prev.address && !manuallyEdited.current.has('address')) updated.address = data.address;
          if (data.zip_code && !prev.zip_code && !manuallyEdited.current.has('zip_code')) updated.zip_code = data.zip_code;
          return updated;
        });
        setDataSuggested(true);
      } catch (e) {
        console.error("Lookup error:", e);
      } finally {
        setIsLookingUp(false);
      }
    };
    
    lookup();
  }, [debouncedPhone]);

  // Track manual edits to prevent overwriting
  const handleCustomerField = (field: string, value: string) => {
    if (dataSuggested) {
      manuallyEdited.current.add(field);
      setDataSuggested(false);
    }
    setCustomerData((prev: any) => ({ ...prev, [field]: value }));
  };

  // Buscar produtos da loja com variantes
  const { data: products } = useQuery({
    queryKey: ["products-with-variants", storeId],
    enabled: !!storeId && open,
    queryFn: async () => {
      const { data } = await supabase
        .from("products")
        .select("*, product_variants(*)")
        .eq("store_id", storeId!)
        .eq("is_active", true)
        .order("name");
      return data;
    }
  });

  // Check if product has variants that need selection
  const productHasSelectableVariants = useCallback((productId: string) => {
    const product = products?.find(p => p.id === productId);
    if (!product?.has_variants) return false;
    
    // Check new model
    if (product.variant_settings && Array.isArray(product.variant_settings) && product.variant_settings.length > 0) {
      return true;
    }
    // Check old model
    if (product.variant_attribute_types && Array.isArray(product.variant_attribute_types) && product.variant_attribute_types.length > 0) {
      return true;
    }
    return false;
  }, [products]);

  // Calculate item price including variant adjustments
  const getItemPrice = useCallback((item: OrderItem) => {
    const product = products?.find(p => p.id === item.product_id);
    if (!product) return 0;
    return (product.current_price || 0) + (item.priceAdjustment || 0);
  }, [products]);

  // Build variant name string
  const buildVariantName = useCallback((item: OrderItem, product: any) => {
    const parts: string[] = [];
    
    // Add variants
    Object.entries(item.selectedVariants).forEach(([key, value]) => {
      if (Array.isArray(value)) {
        if (value.length > 0) parts.push(`${key}: ${value.join(', ')}`);
      } else if (value) {
        parts.push(`${key}: ${value}`);
      }
    });
    
    // Add addons
    Object.entries(item.selectedAddons).forEach(([key, values]) => {
      if (values.length > 0) parts.push(`${key}: ${values.join(', ')}`);
    });
    
    return parts.join(' | ');
  }, []);

  // Calculate price adjustment for an item
  const calculatePriceAdjustment = useCallback((item: OrderItem, product: any) => {
    if (!product) return 0;
    
    const useNewModel = product.variant_settings && 
      Array.isArray(product.variant_settings) && 
      product.variant_settings.length > 0;

    if (!useNewModel && product.product_variants?.length) {
      // Old model - find matching variant
      const variantAttrs = product.variant_attribute_types || [];
      const allSelected = variantAttrs.every((v: any) => {
        const key = v.name.toLowerCase();
        return item.selectedVariants[key] || item.selectedVariants[v.name];
      });
      
      if (allSelected) {
        const matchedVariant = product.product_variants.find((variant: any) => {
          const attrs = variant.attributes as Record<string, string>;
          return variantAttrs.every((v: any) => {
            const key = v.name.toLowerCase();
            const selectedValue = item.selectedVariants[key] || item.selectedVariants[v.name];
            return attrs[key] === selectedValue;
          });
        });
        return matchedVariant?.price_adjustment || 0;
      }
      return 0;
    }

    // New model - calculate from settings
    let total = 0;
    const settings = product.variant_settings || [];
    
    settings.forEach((setting: any) => {
      if (setting.is_addon) {
        const selected = item.selectedAddons[setting.name] || [];
        selected.forEach((value: string) => {
          if (setting.prices_per_value?.[value]) {
            total += setting.prices_per_value[value];
          }
        });
      } else {
        const selected = item.selectedVariants[setting.name] || item.selectedVariants[setting.name.toLowerCase()];
        if (selected && setting.prices_per_value) {
          if (Array.isArray(selected)) {
            selected.forEach((value: string) => {
              if (setting.prices_per_value[value]) {
                total += setting.prices_per_value[value];
              }
            });
          } else if (setting.prices_per_value[selected]) {
            total += setting.prices_per_value[selected];
          }
        }
      }
    });

    return total;
  }, []);

  const addItem = () => {
    setItems([...items, { 
      product_id: "", 
      quantity: 1,
      selectedVariants: {},
      selectedAddons: {},
      priceAdjustment: 0,
      variantName: "",
      variantId: null,
      isExpanded: false,
    }]);
  };

  const removeItem = (index: number) => {
    setItems(items.filter((_, i) => i !== index));
  };

  const updateItem = (index: number, updates: Partial<OrderItem>) => {
    const newItems = [...items];
    newItems[index] = { ...newItems[index], ...updates };
    
    // If product changed, reset variant selections and auto-expand if has variants
    if (updates.product_id && updates.product_id !== items[index].product_id) {
      newItems[index].selectedVariants = {};
      newItems[index].selectedAddons = {};
      newItems[index].priceAdjustment = 0;
      newItems[index].variantName = "";
      newItems[index].variantId = null;
      newItems[index].isExpanded = productHasSelectableVariants(updates.product_id);
    }
    
    setItems(newItems);
    
    // Recalculate coupon when items change
    if (coupon.isValid && coupon.code) {
      validateCouponCode(coupon.code, calculateSubtotal(newItems));
    }
  };

  const handleVariantChange = (index: number, name: string, value: string, allowMultiple: boolean) => {
    const item = items[index];
    const product = products?.find(p => p.id === item.product_id);
    
    let newVariants = { ...item.selectedVariants };
    const key = name.toLowerCase();
    
    if (allowMultiple) {
      const current = newVariants[key];
      if (Array.isArray(current)) {
        if (current.includes(value)) {
          newVariants[key] = current.filter(v => v !== value);
        } else {
          newVariants[key] = [...current, value];
        }
      } else {
        newVariants[key] = [value];
      }
    } else {
      newVariants[key] = value;
    }
    
    const newItem: OrderItem = {
      ...item,
      selectedVariants: newVariants,
    };
    
    // Recalculate price adjustment and variant name
    newItem.priceAdjustment = calculatePriceAdjustment(newItem, product);
    newItem.variantName = buildVariantName(newItem, product);
    
    updateItem(index, newItem);
  };

  const handleAddonChange = (index: number, name: string, value: string) => {
    const item = items[index];
    const product = products?.find(p => p.id === item.product_id);
    
    const current = item.selectedAddons[name] || [];
    let newAddons = { ...item.selectedAddons };
    
    if (current.includes(value)) {
      newAddons[name] = current.filter(v => v !== value);
    } else {
      newAddons[name] = [...current, value];
    }
    
    const newItem: OrderItem = {
      ...item,
      selectedAddons: newAddons,
    };
    
    // Recalculate price adjustment and variant name
    newItem.priceAdjustment = calculatePriceAdjustment(newItem, product);
    newItem.variantName = buildVariantName(newItem, product);
    
    updateItem(index, newItem);
  };

  const calculateSubtotal = (currentItems: OrderItem[] = items) => {
    return currentItems.reduce((sum, item) => {
      const product = products?.find(p => p.id === item.product_id);
      if (!product) return sum;
      const unitPrice = (product.current_price || 0) + (item.priceAdjustment || 0);
      return sum + unitPrice * item.quantity;
    }, 0);
  };

  const calculateTotal = () => {
    const subtotal = calculateSubtotal();
    return Math.max(0, subtotal - coupon.discountAmount);
  };

  const validateCouponCode = async (code: string, subtotal?: number) => {
    if (!code.trim() || !storeId) return;

    setCoupon(prev => ({ ...prev, isValidating: true }));

    const currentSubtotal = subtotal ?? calculateSubtotal();
    const result = await validateCoupon(storeId, code.toUpperCase(), currentSubtotal);

    setCoupon({
      code: code.toUpperCase(),
      isValid: result.valid,
      isValidating: false,
      discountAmount: result.valid ? result.discount : 0,
      message: result.message
    });

    if (result.valid) {
      toast.success(result.message);
    } else {
      toast.error(result.message);
    }
  };

  const removeCoupon = () => {
    setCoupon({
      code: "",
      isValid: null,
      isValidating: false,
      discountAmount: 0,
      message: ""
    });
  };

  // Check if all required variants are selected for an item
  const isItemComplete = useCallback((item: OrderItem) => {
    if (!item.product_id) return false;
    
    const product = products?.find(p => p.id === item.product_id);
    if (!product?.has_variants) return true;
    
    const useNewModel = product.variant_settings && 
      Array.isArray(product.variant_settings) && 
      product.variant_settings.length > 0;

    if (useNewModel) {
      const settings = product.variant_settings as any[];
      if (!Array.isArray(settings)) return true;
      return settings
        .filter((s: any) => s.is_required)
        .every((s: any) => {
          if (s.is_addon) {
            return (item.selectedAddons[s.name] || []).length > 0;
          }
          const selected = item.selectedVariants[s.name] || item.selectedVariants[s.name.toLowerCase()];
          if (Array.isArray(selected)) return selected.length > 0;
          return !!selected;
        });
    }

    // Old model
    const attrs = product.variant_attribute_types as any[] || [];
    if (!Array.isArray(attrs)) return true;
    return attrs.every((attr: any) => {
      const key = attr.name.toLowerCase();
      return item.selectedVariants[key] || item.selectedVariants[attr.name];
    });
  }, [products]);

  const handleSubmit = async () => {
    try {
      // Validar campos com Zod
      const validation = orderSchema.safeParse({
        name: customerData.name || "",
        phone: customerData.phone || "",
        document: customerData.document || "",
        address: customerData.address || "",
        zip_code: customerData.zip_code || "",
      });

      if (!validation.success) {
        const firstError = validation.error.issues[0];
        toast.error(firstError.message);
        return;
      }

      if (items.length === 0) {
        toast.error("Adicione pelo menos um produto");
        return;
      }

      if (items.some(i => !i.product_id)) {
        toast.error("Selecione todos os produtos");
        return;
      }

      // Check if all items have required variants selected
      const incompleteItems = items.filter(item => !isItemComplete(item));
      if (incompleteItems.length > 0) {
        toast.error("Selecione todas as opções obrigatórias dos produtos");
        return;
      }

      setIsCreating(true);

      // Preparar dados para create_order
      const itemsPayload = items.map(item => {
        const product = products?.find(p => p.id === item.product_id);
        const unitPrice = (product?.current_price || 0) + (item.priceAdjustment || 0);
        
        return {
          product_id: item.product_id,
          product_name: product!.name,
          quantity: item.quantity,
          unit_price: unitPrice,
          total_price: unitPrice * item.quantity,
          variant_id: item.variantId,
          variant_name: item.variantName || null,
        };
      });

      const subtotal = calculateSubtotal();
      const totalAmount = calculateTotal();

      const { error } = await supabase.rpc('create_order', {
        p_store_id: storeId!,
        p_customer_type: customerData.type || 'individual',
        p_delivery_option: customerData.delivery_option || 'pickup',
        p_customer_name: customerData.name,
        p_customer_phone: customerData.phone,
        p_customer_document: customerData.document || '',
        p_delivery_address: customerData.delivery_option === 'delivery' ? (customerData.address || '') : '',
        p_delivery_zip_code: customerData.delivery_option === 'delivery' ? (customerData.zip_code || '') : '',
        p_subtotal: subtotal,
        p_shipping_fee: 0,
        p_discount_amount: coupon.discountAmount,
        p_coupon_code: coupon.isValid ? coupon.code : '',
        p_total_amount: totalAmount,
        p_items: itemsPayload
      });

      if (error) throw error;

      toast.success("Pedido criado com sucesso!");
      onSuccess();
      onOpenChange(false);

      // Reset
      setItems([]);
      setCustomerData({ delivery_option: "pickup", type: "individual" });
      setDataSuggested(false);
      manuallyEdited.current.clear();
      removeCoupon();
    } catch (error: any) {
      console.error("Erro ao criar pedido:", error);
      
      const errorMessage = error.message || "";
      
      // Map database errors to user-friendly messages
      if (errorMessage.includes("Loja inválida")) {
        toast.error("Loja não encontrada. Recarregue a página e tente novamente.");
      } else if (errorMessage.includes("Dados do cliente excedem")) {
        toast.error("Dados do cliente muito longos. Verifique nome, telefone ou documento.");
      } else if (errorMessage.includes("Validação de preços falhou")) {
        toast.error("Os preços dos produtos mudaram. Atualize a página e adicione os produtos novamente.", {
          duration: 5000
        });
      } else if (errorMessage.includes("Subtotal não corresponde")) {
        toast.error("Erro no cálculo do subtotal. Atualize a página e tente novamente.");
      } else if (errorMessage.includes("Valor mínimo de compra")) {
        toast.error(errorMessage, { duration: 5000 });
      } else if (errorMessage.includes("Cupom inválido ou expirado")) {
        toast.error("O cupom informado está inválido ou expirado. Remova o cupom e tente novamente.");
        removeCoupon();
      } else if (errorMessage.includes("Cupom inválido")) {
        toast.error("Cupom não encontrado. Verifique o código e tente novamente.");
        removeCoupon();
      } else if (errorMessage.includes("Limite de uso do cupom")) {
        toast.error("Este cupom já atingiu o limite de usos permitidos.");
        removeCoupon();
      } else if (errorMessage.includes("Valor de desconto inválido")) {
        toast.error("Erro no cálculo do desconto. Remova o cupom e aplique novamente.");
        removeCoupon();
      } else if (errorMessage.includes("Estoque insuficiente")) {
        toast.error("Um ou mais produtos não têm estoque suficiente. Verifique as quantidades.", {
          duration: 5000
        });
      } else {
        toast.error("Erro ao criar pedido. Tente novamente ou contate o suporte.");
      }
    } finally {
      setIsCreating(false);
    }
  };

  const subtotal = calculateSubtotal();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-primary/10 text-primary">
              <ShoppingBag className="h-5 w-5" />
            </div>
            <DialogTitle>Lançar Novo Pedido</DialogTitle>
          </div>
          <DialogDescription className="sr-only">
            Criar novo pedido manual
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Dados do Cliente */}
          <div className="border rounded-lg p-4 space-y-4 hover:shadow-sm transition-all">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-blue-500/10 text-blue-600">
                <User className="h-4 w-4" />
              </div>
              <h3 className="font-semibold">Dados do Cliente</h3>
              {isLookingUp && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />}
              {dataSuggested && (
                <Badge variant="secondary" className="gap-1 text-[10px]">
                  <UserCheck className="h-3 w-3" />
                  Dados sugeridos
                </Badge>
              )}
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Nome *</Label>
                <Input
                  value={customerData.name || ""}
                  onChange={(e) => handleCustomerField('name', e.target.value)}
                  placeholder="Nome completo"
                />
              </div>
              <div>
                <Label>Telefone *</Label>
                <Input
                  value={customerData.phone || ""}
                  onChange={(e) => setCustomerData({ ...customerData, phone: e.target.value })}
                  placeholder="(00) 00000-0000"
                />
              </div>
              <div>
                <Label>Tipo de Cliente</Label>
                <Select
                  value={customerData.type}
                  onValueChange={(v) => setCustomerData({ ...customerData, type: v })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="individual">Pessoa Física</SelectItem>
                    <SelectItem value="business">Pessoa Jurídica</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>{customerData.type === 'business' ? 'CNPJ' : 'CPF'} <span className="text-muted-foreground text-xs">(opcional)</span></Label>
                <Input
                  value={customerData.document || ""}
                  onChange={(e) => handleCustomerField('document', e.target.value)}
                  placeholder={customerData.type === 'business' ? "00.000.000/0000-00" : "000.000.000-00"}
                />
              </div>
              <div className="col-span-2">
                <Label>Tipo de Entrega</Label>
                <Select
                  value={customerData.delivery_option}
                  onValueChange={(v) => setCustomerData({ ...customerData, delivery_option: v })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pickup">Retirada na loja</SelectItem>
                    <SelectItem value="delivery">Entrega</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {customerData.delivery_option === 'delivery' && (
                <>
                  <div>
                    <Label>CEP</Label>
                    <Input
                      value={customerData.zip_code || ""}
                      onChange={(e) => handleCustomerField('zip_code', e.target.value)}
                      placeholder="00000-000"
                    />
                  </div>
                  <div>
                    <Label>Endereço Completo</Label>
                    <Input
                      value={customerData.address || ""}
                      onChange={(e) => handleCustomerField('address', e.target.value)}
                      placeholder="Rua, número, bairro"
                    />
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Produtos */}
          <div className="border rounded-lg p-4 space-y-4 hover:shadow-sm transition-all">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-purple-500/10 text-purple-600">
                  <Package className="h-4 w-4" />
                </div>
                <h3 className="font-semibold">Produtos</h3>
              </div>
              <Button size="sm" onClick={addItem} type="button" className="shadow-sm hover:shadow-md transition-all">
                <Plus className="w-4 h-4 mr-2" />
                Adicionar Produto
              </Button>
            </div>

            {items.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">
                Nenhum produto adicionado
              </p>
            ) : (
              items.map((item, index) => {
                const product = products?.find(p => p.id === item.product_id);
                const hasVariants = productHasSelectableVariants(item.product_id);
                const itemPrice = getItemPrice(item);
                const isComplete = isItemComplete(item);

                return (
                  <div key={index} className="border rounded-lg p-3 space-y-3">
                    <div className="flex gap-2 items-end">
                      <div className="flex-1">
                        <Label>Produto</Label>
                        <Select
                          value={item.product_id}
                          onValueChange={(v) => updateItem(index, { product_id: v })}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Selecione" />
                          </SelectTrigger>
                          <SelectContent>
                            {products?.map(p => (
                              <SelectItem key={p.id} value={p.id}>
                                {p.name} - {formatCurrency(p.current_price)}
                                {p.has_variants && " (tem variações)"}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="w-24">
                        <Label>Qtd</Label>
                        <Input
                          type="number"
                          min="1"
                          value={item.quantity}
                          onChange={(e) => updateItem(index, { quantity: parseInt(e.target.value) || 1 })}
                        />
                      </div>

                      <div className="w-28 text-right">
                        <Label className="text-xs text-muted-foreground">Subtotal</Label>
                        <p className="font-medium">{formatCurrency(itemPrice * item.quantity)}</p>
                      </div>

                      <Button
                        variant="destructive"
                        size="icon"
                        onClick={() => removeItem(index)}
                        type="button"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>

                    {/* Variant selector */}
                    {hasVariants && product && (
                      <Collapsible 
                        open={item.isExpanded} 
                        onOpenChange={(open) => updateItem(index, { isExpanded: open })}
                      >
                        <CollapsibleTrigger asChild>
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            className="w-full justify-between"
                            type="button"
                          >
                            <span className="flex items-center gap-2">
                              {!isComplete && (
                                <span className="w-2 h-2 rounded-full bg-orange-500 animate-pulse" />
                              )}
                              {item.variantName || "Selecionar opções..."}
                            </span>
                            {item.isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                          </Button>
                        </CollapsibleTrigger>
                        <CollapsibleContent>
                          <OrderProductVariantSelector
                            product={product as any}
                            selectedVariants={item.selectedVariants}
                            selectedAddons={item.selectedAddons}
                            onVariantChange={(name, value, allowMultiple) => handleVariantChange(index, name, value, allowMultiple)}
                            onAddonChange={(name, value) => handleAddonChange(index, name, value)}
                          />
                        </CollapsibleContent>
                      </Collapsible>
                    )}
                  </div>
                );
              })
            )}
          </div>

          {/* Cupom de Desconto */}
          <div className="border rounded-lg p-4 space-y-4 hover:shadow-sm transition-all">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-amber-500/10 text-amber-600">
                <Tag className="w-4 h-4" />
              </div>
              <h3 className="font-semibold">Cupom de Desconto</h3>
            </div>

            {coupon.isValid ? (
              <div className="flex items-center justify-between bg-green-50 dark:bg-green-950/30 border border-green-200 dark:border-green-800 rounded-lg p-3">
                <div className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-green-600" />
                  <span className="font-medium text-green-700 dark:text-green-400">{coupon.code}</span>
                  <span className="text-sm text-green-600 dark:text-green-500">
                    (-{formatCurrency(coupon.discountAmount)})
                  </span>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={removeCoupon}
                  className="h-8 px-2 text-muted-foreground hover:text-destructive"
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
            ) : (
              <div className="flex gap-2">
                <Input
                  value={coupon.code}
                  onChange={(e) => setCoupon(prev => ({ ...prev, code: e.target.value.toUpperCase() }))}
                  placeholder="Digite o código do cupom"
                  className="uppercase"
                  disabled={items.length === 0}
                />
                <Button
                  variant="outline"
                  onClick={() => validateCouponCode(coupon.code)}
                  disabled={!coupon.code.trim() || coupon.isValidating || items.length === 0}
                  type="button"
                >
                  {coupon.isValidating ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    "Aplicar"
                  )}
                </Button>
              </div>
            )}

            {items.length === 0 && (
              <p className="text-xs text-muted-foreground">
                Adicione produtos para aplicar um cupom
              </p>
            )}
          </div>

          {/* Resumo do Pedido */}
          {items.length > 0 && (
            <div className="border rounded-lg p-4 space-y-2 bg-muted/30 hover:shadow-sm transition-all">
              <div className="flex items-center gap-2 mb-3">
                <div className="p-1.5 rounded-lg bg-green-500/10 text-green-600">
                  <Receipt className="w-4 h-4" />
                </div>
                <h3 className="font-semibold">Resumo do Pedido</h3>
              </div>
              
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Subtotal</span>
                <span>{formatCurrency(subtotal)}</span>
              </div>
              
              {coupon.isValid && coupon.discountAmount > 0 && (
                <div className="flex justify-between text-sm text-green-600">
                  <span>Desconto ({coupon.code})</span>
                  <span>-{formatCurrency(coupon.discountAmount)}</span>
                </div>
              )}
              
              <div className="flex justify-between text-lg font-bold border-t pt-2 mt-2">
                <span>Total</span>
                <span className="text-primary">{formatCurrency(calculateTotal())}</span>
              </div>
            </div>
          )}

          {/* Botões */}
          <div className="flex gap-2 justify-end">
            <Button variant="outline" onClick={() => onOpenChange(false)} type="button">
              Cancelar
            </Button>
            <Button onClick={handleSubmit} disabled={isCreating} type="button">
              {isCreating ? "Criando..." : "Criar Pedido"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
