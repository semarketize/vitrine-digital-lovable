import { useState, useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAdminStore } from "@/hooks/useAdminStore";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { ShoppingBag, Plus, Minus, Trash2, Lock, DollarSign, ArrowDownCircle, ArrowUpCircle, Receipt, History, CheckCircle2 } from "lucide-react";
import { PDVProductSearch } from "@/components/admin/pdv/PDVProductSearch";
import { OpenCashRegister } from "@/components/admin/pdv/OpenCashRegister";
import { CloseCashRegister } from "@/components/admin/pdv/CloseCashRegister";
import { CashMovementDialog } from "@/components/admin/pdv/CashMovementDialog";
import { CashRegisterSummary } from "@/components/admin/pdv/CashRegisterSummary";
import { CashRegisterHistory } from "@/components/admin/pdv/CashRegisterHistory";
import { SaleReceipt } from "@/components/admin/pdv/SaleReceipt";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

interface CartItem {
  productId: string;
  name: string;
  quantity: number;
  unitPrice: number;
  imageUrl?: string;
}

const movementTypeLabel = (type: string) => {
  switch (type) {
    case "sale": return "Venda";
    case "withdrawal": return "Retirada";
    case "supply": return "Entrada";
    default: return type;
  }
};

const PDV = () => {
  const { store, user } = useAdminStore();
  const storeId = store?.id;
  const userId = user?.id;
  const queryClient = useQueryClient();

  const [cart, setCart] = useState<CartItem[]>([]);
  const [paymentMethod, setPaymentMethod] = useState("money");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [processing, setProcessing] = useState(false);
  const [activeTab, setActiveTab] = useState("current");

  const [openCashDialog, setOpenCashDialog] = useState(false);
  const [closeCashDialog, setCloseCashDialog] = useState(false);
  const [movementType, setMovementType] = useState<"withdrawal" | "supply">("withdrawal");
  const [movementDialogOpen, setMovementDialogOpen] = useState(false);
  const [receiptData, setReceiptData] = useState<any>(null);

  const { data: activeRegister, refetch: refetchRegister } = useQuery({
    queryKey: ["cash-register-active", storeId],
    enabled: !!storeId,
    queryFn: async () => {
      const { data } = await supabase
        .from("cash_registers")
        .select("*")
        .eq("store_id", storeId!)
        .eq("status", "open")
        .order("opened_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      return data;
    },
  });

  const { data: movements, refetch: refetchMovements } = useQuery({
    queryKey: ["cash-movements", activeRegister?.id],
    enabled: !!activeRegister?.id,
    queryFn: async () => {
      const { data } = await supabase
        .from("cash_movements")
        .select("*")
        .eq("cash_register_id", activeRegister!.id)
        .order("created_at", { ascending: false });
      return data || [];
    },
  });

  const summary = useMemo(() => {
    if (!movements || !activeRegister) return { totalSales: 0, totalWithdrawals: 0, totalSupplies: 0, salesCount: 0 };
    const totalSales = movements.filter((m: any) => m.type === "sale").reduce((s: number, m: any) => s + Number(m.amount), 0);
    const totalWithdrawals = movements.filter((m: any) => m.type === "withdrawal").reduce((s: number, m: any) => s + Number(m.amount), 0);
    const totalSupplies = movements.filter((m: any) => m.type === "supply").reduce((s: number, m: any) => s + Number(m.amount), 0);
    const salesCount = movements.filter((m: any) => m.type === "sale").length;
    return { totalSales, totalWithdrawals, totalSupplies, salesCount };
  }, [movements, activeRegister]);

  const expectedAmount = (activeRegister ? Number(activeRegister.opening_amount) : 0) + summary.totalSales + summary.totalSupplies - summary.totalWithdrawals;

  const addToCart = (product: any) => {
    setCart(prev => {
      const existing = prev.find(i => i.productId === product.id);
      if (existing) {
        return prev.map(i => i.productId === product.id ? { ...i, quantity: i.quantity + 1 } : i);
      }
      return [...prev, {
        productId: product.id,
        name: product.name,
        quantity: 1,
        unitPrice: product.current_price,
        imageUrl: product.product_images?.[0]?.image_url,
      }];
    });
  };

  const updateQuantity = (productId: string, delta: number) => {
    setCart(prev => prev.map(i => {
      if (i.productId !== productId) return i;
      const newQty = i.quantity + delta;
      return newQty > 0 ? { ...i, quantity: newQty } : i;
    }).filter(i => i.quantity > 0));
  };

  const removeFromCart = (productId: string) => {
    setCart(prev => prev.filter(i => i.productId !== productId));
  };

  const subtotal = cart.reduce((s, i) => s + i.unitPrice * i.quantity, 0);

  const handleFinalizeSale = async () => {
    if (cart.length === 0) { toast.error("Adicione produtos ao carrinho"); return; }
    if (!activeRegister) { toast.error("Abra o caixa primeiro"); return; }

    setProcessing(true);
    try {
      const items = cart.map(i => ({
        product_id: i.productId,
        quantity: i.quantity,
        unit_price: i.unitPrice,
      }));

      const { data, error } = await supabase.rpc("create_order", {
        p_store_id: storeId!,
        p_customer_type: "balcao" as any,
        p_delivery_option: "pickup" as any,
        p_customer_name: customerName || "Cliente PDV",
        p_customer_phone: customerPhone || "",
        p_customer_document: "",
        p_delivery_address: "",
        p_delivery_zip_code: "",
        p_subtotal: subtotal,
        p_shipping_fee: 0,
        p_discount_amount: 0,
        p_coupon_code: "",
        p_total_amount: subtotal,
        p_items: items,
        p_payment_method: paymentMethod,
        p_payment_discount: 0,
      });

      if (error) throw error;

      const orderNumber = data?.[0]?.order_number || "---";

      setReceiptData({
        storeName: store?.name || "Loja",
        orderNumber,
        items: cart.map(i => ({ name: i.name, quantity: i.quantity, unitPrice: i.unitPrice, total: i.unitPrice * i.quantity })),
        subtotal,
        total: subtotal,
        paymentMethod,
        customerName: customerName || undefined,
        customerPhone: customerPhone || undefined,
        date: new Date(),
      });

      setCart([]);
      setCustomerName("");
      setCustomerPhone("");
      toast.success(`Venda #${orderNumber} finalizada!`);

      refetchMovements();
      queryClient.invalidateQueries({ queryKey: ["orders"] });
    } catch (err: any) {
      toast.error(err.message || "Erro ao finalizar venda");
      console.error(err);
    }
    setProcessing(false);
  };

  const refreshAll = () => {
    refetchRegister();
    refetchMovements();
    queryClient.invalidateQueries({ queryKey: ["cash-register-history"] });
  };

  const paymentLabels: Record<string, string> = {
    money: "Dinheiro", pix: "PIX", credit: "Cartão Crédito", debit: "Cartão Débito",
  };

  // No open register → welcome card
  if (!activeRegister) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <ShoppingBag className="h-6 w-6 text-primary" /> Ponto de Venda (PDV)
        </h1>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList>
            <TabsTrigger value="current">Caixa Atual</TabsTrigger>
            <TabsTrigger value="history" className="flex items-center gap-1">
              <History className="h-3.5 w-3.5" /> Histórico
            </TabsTrigger>
          </TabsList>

          <TabsContent value="current">
            <div className="flex items-center justify-center min-h-[50vh]">
              <Card className="max-w-md w-full">
                <CardContent className="p-8 space-y-6">
                  <div className="text-center space-y-2">
                    <DollarSign className="h-16 w-16 mx-auto text-primary opacity-60" />
                    <h2 className="text-xl font-semibold">Bem-vindo ao PDV</h2>
                    <p className="text-sm text-muted-foreground">
                      Gerencie suas vendas presenciais de forma simples e organizada.
                    </p>
                  </div>

                  <div className="space-y-3 text-sm">
                    <div className="flex items-start gap-3">
                      <CheckCircle2 className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                      <span>Registre vendas presenciais de forma rápida</span>
                    </div>
                    <div className="flex items-start gap-3">
                      <CheckCircle2 className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                      <span>Controle entradas e retiradas de dinheiro do caixa</span>
                    </div>
                    <div className="flex items-start gap-3">
                      <CheckCircle2 className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                      <span>Acompanhe o saldo do caixa em tempo real</span>
                    </div>
                    <div className="flex items-start gap-3">
                      <CheckCircle2 className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                      <span>Veja o histórico completo de todos os turnos</span>
                    </div>
                  </div>

                  <Button size="lg" className="w-full" onClick={() => setOpenCashDialog(true)}>
                    <DollarSign className="h-4 w-4 mr-2" /> Abrir Caixa
                  </Button>

                  <button
                    onClick={() => setActiveTab("history")}
                    className="text-xs text-muted-foreground hover:text-primary underline w-full text-center transition-colors"
                  >
                    Ver histórico de caixas anteriores
                  </button>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="history">
            {storeId && <CashRegisterHistory storeId={storeId} />}
          </TabsContent>
        </Tabs>

        {storeId && userId && (
          <OpenCashRegister open={openCashDialog} onOpenChange={setOpenCashDialog} storeId={storeId} userId={userId} onOpened={refreshAll} />
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <ShoppingBag className="h-6 w-6 text-primary" /> PDV
          </h1>
          <p className="text-sm text-muted-foreground">
            Caixa aberto em {format(new Date(activeRegister.opened_at), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => { setMovementType("supply"); setMovementDialogOpen(true); }}>
            <ArrowUpCircle className="h-4 w-4 mr-1" /> Entrada
          </Button>
          <Button variant="outline" size="sm" onClick={() => { setMovementType("withdrawal"); setMovementDialogOpen(true); }}>
            <ArrowDownCircle className="h-4 w-4 mr-1" /> Retirada
          </Button>
          <Button variant="destructive" size="sm" onClick={() => setCloseCashDialog(true)}>
            <Lock className="h-4 w-4 mr-1" /> Fechar Caixa
          </Button>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="current">Caixa Atual</TabsTrigger>
          <TabsTrigger value="history" className="flex items-center gap-1">
            <History className="h-3.5 w-3.5" /> Histórico
          </TabsTrigger>
        </TabsList>

        <TabsContent value="current">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Left: Product search + Cart */}
            <div className="lg:col-span-2 space-y-4">
              <PDVProductSearch onAddProduct={addToCart} />

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-base">Carrinho ({cart.length} {cart.length === 1 ? "item" : "itens"})</CardTitle>
                </CardHeader>
                <CardContent className="p-4">
                  {cart.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-8">
                      Busque um produto acima para adicionar ao carrinho
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {cart.map((item) => (
                        <div key={item.productId} className="flex items-center gap-3 bg-muted/30 rounded-lg p-3">
                          {item.imageUrl ? (
                            <img src={item.imageUrl} alt="" className="w-12 h-12 rounded object-cover" />
                          ) : (
                            <div className="w-12 h-12 rounded bg-muted" />
                          )}
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium truncate">{item.name}</p>
                            <p className="text-xs text-muted-foreground">R$ {item.unitPrice.toFixed(2)} un.</p>
                          </div>
                          <div className="flex items-center gap-1">
                            <Button variant="outline" size="icon" className="h-7 w-7" onClick={() => updateQuantity(item.productId, -1)}>
                              <Minus className="h-3 w-3" />
                            </Button>
                            <span className="w-8 text-center text-sm font-medium">{item.quantity}</span>
                            <Button variant="outline" size="icon" className="h-7 w-7" onClick={() => updateQuantity(item.productId, 1)}>
                              <Plus className="h-3 w-3" />
                            </Button>
                          </div>
                          <span className="text-sm font-semibold w-20 text-right">
                            R$ {(item.unitPrice * item.quantity).toFixed(2)}
                          </span>
                          <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => removeFromCart(item.productId)}>
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      ))}

                      <div className="border-t pt-3 space-y-3">
                        <div className="flex justify-between text-lg font-bold">
                          <span>Total</span>
                          <span>R$ {subtotal.toFixed(2)}</span>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <Label className="text-xs">Cliente (opcional)</Label>
                            <Input placeholder="Nome" value={customerName} onChange={(e) => setCustomerName(e.target.value)} className="mt-1 h-9" />
                          </div>
                          <div>
                            <Label className="text-xs">Telefone (opcional)</Label>
                            <Input placeholder="(00) 00000-0000" value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} className="mt-1 h-9" />
                          </div>
                        </div>

                        <div>
                          <Label className="text-xs">Forma de pagamento</Label>
                          <div className="grid grid-cols-4 gap-2 mt-1">
                            {Object.entries(paymentLabels).map(([key, label]) => (
                              <Button
                                key={key}
                                variant={paymentMethod === key ? "default" : "outline"}
                                size="sm"
                                className="text-xs"
                                onClick={() => setPaymentMethod(key)}
                              >
                                {label}
                              </Button>
                            ))}
                          </div>
                        </div>

                        <Button className="w-full h-12 text-base" size="lg" disabled={processing || cart.length === 0} onClick={handleFinalizeSale}>
                          {processing ? "Processando..." : `Finalizar Venda • R$ ${subtotal.toFixed(2)}`}
                        </Button>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Right: Cash register summary */}
            <div className="space-y-4">
              <CashRegisterSummary
                openingAmount={Number(activeRegister.opening_amount) || 0}
                totalSales={summary.totalSales}
                totalWithdrawals={summary.totalWithdrawals}
                totalSupplies={summary.totalSupplies}
                salesCount={summary.salesCount}
              />

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-base">Movimentações do turno</CardTitle>
                </CardHeader>
                <CardContent className="p-4">
                  {!movements || movements.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-4">Nenhuma movimentação</p>
                  ) : (
                    <div className="space-y-2 max-h-64 overflow-y-auto">
                      {movements.slice(0, 15).map((m: any) => (
                        <div key={m.id} className="flex items-center justify-between text-sm py-1.5 border-b last:border-0">
                          <div className="flex items-center gap-2">
                            {m.type === "sale" && <ShoppingBag className="h-3.5 w-3.5 text-green-600" />}
                            {m.type === "withdrawal" && <ArrowDownCircle className="h-3.5 w-3.5 text-destructive" />}
                            {m.type === "supply" && <ArrowUpCircle className="h-3.5 w-3.5 text-blue-600" />}
                            <span className="text-xs font-medium">{movementTypeLabel(m.type)}</span>
                            <span className="truncate max-w-[100px] text-xs text-muted-foreground">{m.description}</span>
                            <span className="text-xs text-muted-foreground">{format(new Date(m.created_at), "HH:mm")}</span>
                          </div>
                          <span className={`font-medium ${m.type === "withdrawal" ? "text-destructive" : ""}`}>
                            {m.type === "withdrawal" ? "-" : "+"}R$ {Number(m.amount).toFixed(2)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="history">
          {storeId && <CashRegisterHistory storeId={storeId} />}
        </TabsContent>
      </Tabs>

      {/* Dialogs */}
      <CloseCashRegister
        open={closeCashDialog}
        onOpenChange={setCloseCashDialog}
        registerId={activeRegister.id}
        expectedAmount={expectedAmount}
        onClosed={refreshAll}
      />
      {storeId && userId && (
        <>
          <CashMovementDialog
            open={movementDialogOpen}
            onOpenChange={setMovementDialogOpen}
            type={movementType}
            registerId={activeRegister.id}
            storeId={storeId}
            userId={userId}
            onSaved={refreshAll}
          />
          <OpenCashRegister open={openCashDialog} onOpenChange={setOpenCashDialog} storeId={storeId} userId={userId} onOpened={refreshAll} />
        </>
      )}
      {receiptData && (
        <SaleReceipt open={!!receiptData} onOpenChange={() => setReceiptData(null)} {...receiptData} />
      )}
    </div>
  );
};

export default PDV;
