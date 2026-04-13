import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAdminStore } from "@/hooks/useAdminStore";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Search, Users, Repeat, DollarSign, MessageCircle, Eye, X, Plus, Download } from "lucide-react";
import { normalizePhoneBR } from "@/lib/whatsapp";
import { toast } from "sonner";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

interface StoreCustomer {
  id: string;
  store_id: string;
  customer_name: string;
  customer_phone: string;
  customer_email: string | null;
  customer_document: string | null;
  delivery_address: string | null;
  delivery_zip_code: string | null;
  notes: string | null;
  tags: string[] | null;
  total_orders: number;
  total_spent: number;
  last_order_at: string | null;
  first_order_at: string | null;
  created_at: string;
  updated_at: string;
}

const formatCurrency = (value: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value);

const formatPhone = (phone: string) => {
  if (!phone) return "";
  const digits = phone.replace(/\D/g, "");
  if (digits.length === 11) return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
  if (digits.length === 10) return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  return phone;
};

const Customers = () => {
  const { store } = useAdminStore();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [selectedCustomer, setSelectedCustomer] = useState<StoreCustomer | null>(null);
  const [editNotes, setEditNotes] = useState("");
  const [newTag, setNewTag] = useState("");

  const { data: customers = [], isLoading } = useQuery({
    queryKey: ["store-customers", store?.id],
    enabled: !!store?.id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("store_customers")
        .select("*")
        .eq("store_id", store!.id)
        .order("last_order_at", { ascending: false });
      if (error) throw error;
      return data as StoreCustomer[];
    },
  });

  const updateCustomerMutation = useMutation({
    mutationFn: async ({ id, notes, tags }: { id: string; notes?: string; tags?: string[] }) => {
      const updateData: Record<string, any> = {};
      if (notes !== undefined) updateData.notes = notes;
      if (tags !== undefined) updateData.tags = tags;
      const { error } = await supabase.from("store_customers").update(updateData).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["store-customers"] });
      toast.success("Cliente atualizado!");
    },
  });

  const filtered = customers.filter((c) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      c.customer_name?.toLowerCase().includes(q) ||
      c.customer_phone?.includes(q) ||
      c.customer_email?.toLowerCase().includes(q)
    );
  });

  const totalCustomers = customers.length;
  const recurringCustomers = customers.filter((c) => c.total_orders > 1).length;
  const avgTicket = totalCustomers > 0
    ? customers.reduce((sum, c) => sum + (c.total_spent / Math.max(c.total_orders, 1)), 0) / totalCustomers
    : 0;

  const openWhatsApp = (phone: string, name: string) => {
    const normalized = normalizePhoneBR(phone);
    const msg = encodeURIComponent(`Olá ${name}! Tudo bem?`);
    window.open(`https://wa.me/${normalized}?text=${msg}`, "_blank");
  };

  const openDetail = (customer: StoreCustomer) => {
    setSelectedCustomer(customer);
    setEditNotes(customer.notes || "");
  };

  const saveNotes = () => {
    if (!selectedCustomer) return;
    updateCustomerMutation.mutate({ id: selectedCustomer.id, notes: editNotes });
    setSelectedCustomer({ ...selectedCustomer, notes: editNotes });
  };

  const addTag = () => {
    if (!selectedCustomer || !newTag.trim()) return;
    const currentTags = selectedCustomer.tags || [];
    if (currentTags.includes(newTag.trim())) return;
    const updatedTags = [...currentTags, newTag.trim()];
    updateCustomerMutation.mutate({ id: selectedCustomer.id, tags: updatedTags });
    setSelectedCustomer({ ...selectedCustomer, tags: updatedTags });
    setNewTag("");
  };

  const removeTag = (tag: string) => {
    if (!selectedCustomer) return;
    const updatedTags = (selectedCustomer.tags || []).filter((t) => t !== tag);
    updateCustomerMutation.mutate({ id: selectedCustomer.id, tags: updatedTags });
    setSelectedCustomer({ ...selectedCustomer, tags: updatedTags });
  };

  const exportCSV = () => {
    const header = "Nome,Telefone,Email,Documento,Pedidos,Total Gasto,Último Pedido,Tags\n";
    const rows = customers.map((c) =>
      [
        c.customer_name,
        c.customer_phone,
        c.customer_email || "",
        c.customer_document || "",
        c.total_orders,
        c.total_spent,
        c.last_order_at ? format(new Date(c.last_order_at), "dd/MM/yyyy") : "",
        (c.tags || []).join("; "),
      ].join(",")
    ).join("\n");
    const blob = new Blob([header + rows], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "clientes.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Clientes</h1>
          <p className="text-muted-foreground text-sm">Gerencie sua base de clientes</p>
        </div>
        <Button variant="outline" size="sm" onClick={exportCSV}>
          <Download className="w-4 h-4 mr-2" />
          Exportar
        </Button>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <div className="p-2 rounded-lg bg-primary/10">
              <Users className="w-5 h-5 text-primary" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">{totalCustomers}</p>
              <p className="text-xs text-muted-foreground">Total de clientes</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <div className="p-2 rounded-lg bg-green-500/10">
              <Repeat className="w-5 h-5 text-green-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">{recurringCustomers}</p>
              <p className="text-xs text-muted-foreground">Recorrentes (2+ pedidos)</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <div className="p-2 rounded-lg bg-amber-500/10">
              <DollarSign className="w-5 h-5 text-amber-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">{formatCurrency(avgTicket)}</p>
              <p className="text-xs text-muted-foreground">Ticket médio</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          placeholder="Buscar por nome ou telefone..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-10"
        />
      </div>

      {/* Table */}
      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-4 space-y-3">
              {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}
            </div>
          ) : filtered.length === 0 ? (
            <div className="p-8 text-center text-muted-foreground">
              <Users className="w-12 h-12 mx-auto mb-3 opacity-30" />
              <p>Nenhum cliente encontrado</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nome</TableHead>
                  <TableHead>Telefone</TableHead>
                  <TableHead className="hidden md:table-cell">Pedidos</TableHead>
                  <TableHead className="hidden md:table-cell">Total gasto</TableHead>
                  <TableHead className="hidden lg:table-cell">Último pedido</TableHead>
                  <TableHead className="hidden lg:table-cell">Tags</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((customer) => (
                  <TableRow key={customer.id} className="cursor-pointer hover:bg-muted/50" onClick={() => openDetail(customer)}>
                    <TableCell className="font-medium">{customer.customer_name}</TableCell>
                    <TableCell className="text-muted-foreground">{formatPhone(customer.customer_phone)}</TableCell>
                    <TableCell className="hidden md:table-cell">{customer.total_orders}</TableCell>
                    <TableCell className="hidden md:table-cell">{formatCurrency(customer.total_spent)}</TableCell>
                    <TableCell className="hidden lg:table-cell text-muted-foreground">
                      {customer.last_order_at
                        ? format(new Date(customer.last_order_at), "dd/MM/yy", { locale: ptBR })
                        : "—"}
                    </TableCell>
                    <TableCell className="hidden lg:table-cell">
                      <div className="flex gap-1 flex-wrap">
                        {(customer.tags || []).slice(0, 2).map((tag) => (
                          <Badge key={tag} variant="secondary" className="text-[10px]">{tag}</Badge>
                        ))}
                        {(customer.tags || []).length > 2 && (
                          <Badge variant="outline" className="text-[10px]">+{(customer.tags || []).length - 2}</Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1" onClick={(e) => e.stopPropagation()}>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-green-600"
                          onClick={() => openWhatsApp(customer.customer_phone, customer.customer_name)}
                        >
                          <MessageCircle className="w-4 h-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openDetail(customer)}>
                          <Eye className="w-4 h-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Detail Sheet */}
      <Sheet open={!!selectedCustomer} onOpenChange={(open) => !open && setSelectedCustomer(null)}>
        <SheetContent className="w-full sm:max-w-md overflow-y-auto">
          {selectedCustomer && (
            <>
              <SheetHeader>
                <SheetTitle>{selectedCustomer.customer_name}</SheetTitle>
              </SheetHeader>
              <div className="mt-6 space-y-6">
                {/* Contact info */}
                <div className="space-y-3">
                  <h3 className="text-sm font-semibold text-foreground">Contato</h3>
                  <div className="text-sm space-y-1.5 text-muted-foreground">
                    <p>📱 {formatPhone(selectedCustomer.customer_phone)}</p>
                    {selectedCustomer.customer_email && <p>📧 {selectedCustomer.customer_email}</p>}
                    {selectedCustomer.customer_document && <p>📄 {selectedCustomer.customer_document}</p>}
                    {selectedCustomer.delivery_address && <p>📍 {selectedCustomer.delivery_address}</p>}
                    {selectedCustomer.delivery_zip_code && <p>📮 CEP: {selectedCustomer.delivery_zip_code}</p>}
                  </div>
                  <Button
                    size="sm"
                    className="w-full bg-green-600 hover:bg-green-700 text-white"
                    onClick={() => openWhatsApp(selectedCustomer.customer_phone, selectedCustomer.customer_name)}
                  >
                    <MessageCircle className="w-4 h-4 mr-2" />
                    Enviar WhatsApp
                  </Button>
                </div>

                {/* Stats */}
                <div className="space-y-3">
                  <h3 className="text-sm font-semibold text-foreground">Resumo</h3>
                  <div className="grid grid-cols-2 gap-3">
                    <Card>
                      <CardContent className="p-3 text-center">
                        <p className="text-xl font-bold text-foreground">{selectedCustomer.total_orders}</p>
                        <p className="text-[11px] text-muted-foreground">Pedidos</p>
                      </CardContent>
                    </Card>
                    <Card>
                      <CardContent className="p-3 text-center">
                        <p className="text-xl font-bold text-foreground">{formatCurrency(selectedCustomer.total_spent)}</p>
                        <p className="text-[11px] text-muted-foreground">Total gasto</p>
                      </CardContent>
                    </Card>
                  </div>
                  <div className="text-xs text-muted-foreground space-y-1">
                    {selectedCustomer.first_order_at && (
                      <p>Primeiro pedido: {format(new Date(selectedCustomer.first_order_at), "dd/MM/yyyy", { locale: ptBR })}</p>
                    )}
                    {selectedCustomer.last_order_at && (
                      <p>Último pedido: {format(new Date(selectedCustomer.last_order_at), "dd/MM/yyyy", { locale: ptBR })}</p>
                    )}
                    <p>Ticket médio: {formatCurrency(selectedCustomer.total_spent / Math.max(selectedCustomer.total_orders, 1))}</p>
                  </div>
                </div>

                {/* Tags */}
                <div className="space-y-3">
                  <h3 className="text-sm font-semibold text-foreground">Tags</h3>
                  <div className="flex flex-wrap gap-1.5">
                    {(selectedCustomer.tags || []).map((tag) => (
                      <Badge key={tag} variant="secondary" className="gap-1">
                        {tag}
                        <button onClick={() => removeTag(tag)} className="hover:text-destructive">
                          <X className="w-3 h-3" />
                        </button>
                      </Badge>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <Input
                      placeholder="Nova tag..."
                      value={newTag}
                      onChange={(e) => setNewTag(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && addTag()}
                      className="h-8 text-sm"
                    />
                    <Button size="sm" variant="outline" onClick={addTag} className="h-8">
                      <Plus className="w-3 h-3" />
                    </Button>
                  </div>
                </div>

                {/* Notes */}
                <div className="space-y-3">
                  <h3 className="text-sm font-semibold text-foreground">Notas internas</h3>
                  <Textarea
                    placeholder="Observações sobre este cliente..."
                    value={editNotes}
                    onChange={(e) => setEditNotes(e.target.value)}
                    rows={3}
                    className="text-sm"
                  />
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={saveNotes}
                    disabled={editNotes === (selectedCustomer.notes || "")}
                  >
                    Salvar notas
                  </Button>
                </div>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
};

export default Customers;
