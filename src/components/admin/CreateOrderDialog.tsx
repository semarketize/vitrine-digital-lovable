import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Plus, Trash2 } from "lucide-react";
import { useQuery } from "@tanstack/react-query";

interface CreateOrderDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  storeId?: string;
  onSuccess: () => void;
}

interface OrderItem {
  product_id: string;
  quantity: number;
}

export const CreateOrderDialog = ({ open, onOpenChange, storeId, onSuccess }: CreateOrderDialogProps) => {
  const [items, setItems] = useState<OrderItem[]>([]);
  const [customerData, setCustomerData] = useState<any>({
    delivery_option: "pickup",
    type: "individual"
  });
  const [isCreating, setIsCreating] = useState(false);

  // Buscar produtos da loja
  const { data: products } = useQuery({
    queryKey: ["products", storeId],
    enabled: !!storeId && open,
    queryFn: async () => {
      const { data } = await supabase
        .from("products")
        .select("*")
        .eq("store_id", storeId!)
        .eq("is_active", true)
        .order("name");
      return data;
    }
  });

  const addItem = () => {
    setItems([...items, { product_id: "", quantity: 1 }]);
  };

  const removeItem = (index: number) => {
    setItems(items.filter((_, i) => i !== index));
  };

  const updateItem = (index: number, field: keyof OrderItem, value: any) => {
    const newItems = [...items];
    newItems[index] = { ...newItems[index], [field]: value };
    setItems(newItems);
  };

  const calculateTotal = () => {
    return items.reduce((sum, item) => {
      const product = products?.find(p => p.id === item.product_id);
      return sum + (product?.current_price || 0) * item.quantity;
    }, 0);
  };

  const handleSubmit = async () => {
    try {
      // Validar campos obrigatórios
      if (!customerData.name || !customerData.phone) {
        toast.error("Preencha os dados do cliente");
        return;
      }

      if (!customerData.document) {
        toast.error("Preencha o CPF/CNPJ do cliente");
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

      setIsCreating(true);

      // Preparar dados para create_order
      const itemsPayload = items.map(item => {
        const product = products?.find(p => p.id === item.product_id);
        return {
          product_id: item.product_id,
          product_name: product!.name,
          quantity: item.quantity,
          unit_price: product!.current_price,
          total_price: product!.current_price * item.quantity
        };
      });

      const subtotal = calculateTotal();

      const { error } = await supabase.rpc('create_order', {
        p_store_id: storeId!,
        p_customer_type: customerData.type || 'individual',
        p_delivery_option: customerData.delivery_option || 'pickup',
        p_customer_name: customerData.name,
        p_customer_phone: customerData.phone,
        p_customer_document: customerData.document,
        p_delivery_address: customerData.delivery_option === 'delivery' ? customerData.address : null,
        p_delivery_zip_code: customerData.delivery_option === 'delivery' ? customerData.zip_code : null,
        p_subtotal: subtotal,
        p_shipping_fee: 0,
        p_discount_amount: 0,
        p_coupon_code: null,
        p_total_amount: subtotal,
        p_items: itemsPayload
      });

      if (error) throw error;

      toast.success("Pedido criado com sucesso!");
      onSuccess();
      onOpenChange(false);

      // Reset
      setItems([]);
      setCustomerData({ delivery_option: "pickup", type: "individual" });
    } catch (error: any) {
      console.error(error);
      toast.error(error.message || "Erro ao criar pedido");
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Lançar Novo Pedido</DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Dados do Cliente */}
          <div className="border rounded-lg p-4 space-y-4">
            <h3 className="font-semibold">Dados do Cliente</h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Nome *</Label>
                <Input
                  value={customerData.name || ""}
                  onChange={(e) => setCustomerData({ ...customerData, name: e.target.value })}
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
                <Label>{customerData.type === 'business' ? 'CNPJ' : 'CPF'} *</Label>
                <Input
                  value={customerData.document || ""}
                  onChange={(e) => setCustomerData({ ...customerData, document: e.target.value })}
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
                      onChange={(e) => setCustomerData({ ...customerData, zip_code: e.target.value })}
                      placeholder="00000-000"
                    />
                  </div>
                  <div>
                    <Label>Endereço Completo</Label>
                    <Input
                      value={customerData.address || ""}
                      onChange={(e) => setCustomerData({ ...customerData, address: e.target.value })}
                      placeholder="Rua, número, bairro"
                    />
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Produtos */}
          <div className="border rounded-lg p-4 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold">Produtos</h3>
              <Button size="sm" onClick={addItem} type="button">
                <Plus className="w-4 h-4 mr-2" />
                Adicionar Produto
              </Button>
            </div>

            {items.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">
                Nenhum produto adicionado
              </p>
            ) : (
              items.map((item, index) => (
                <div key={index} className="flex gap-2 items-end">
                  <div className="flex-1">
                    <Label>Produto</Label>
                    <Select
                      value={item.product_id}
                      onValueChange={(v) => updateItem(index, 'product_id', v)}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione" />
                      </SelectTrigger>
                      <SelectContent>
                        {products?.map(p => (
                          <SelectItem key={p.id} value={p.id}>
                            {p.name} - R$ {p.current_price.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="w-24">
                    <Label>Quantidade</Label>
                    <Input
                      type="number"
                      min="1"
                      value={item.quantity}
                      onChange={(e) => updateItem(index, 'quantity', parseInt(e.target.value) || 1)}
                    />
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
              ))
            )}
          </div>

          {/* Total */}
          {items.length > 0 && (
            <div className="flex justify-between items-center text-xl font-bold border-t pt-4">
              <span>Total:</span>
              <span className="text-green-600">R$ {calculateTotal().toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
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