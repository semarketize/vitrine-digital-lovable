import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import { 
  Megaphone, MapPin, Settings2, Shield, Mail, Plus, Pencil, Trash2, 
  Search, Download, Users, AlertTriangle, CheckCircle, XCircle,
  Image, HardDrive, Building2, Loader2, RefreshCw, FileText
} from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { exportCitiesToPDF } from "@/lib/exports";

// ============ ANNOUNCEMENTS TAB ============
const AnnouncementsTab = () => {
  const queryClient = useQueryClient();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingAnnouncement, setEditingAnnouncement] = useState<any>(null);
  const [formData, setFormData] = useState({ title: "", content: "", link_url: "", is_active: true });

  const { data: announcements, isLoading } = useQuery({
    queryKey: ["admin-announcements"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("announcements")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const saveMutation = useMutation({
    mutationFn: async (data: typeof formData & { id?: string }) => {
      if (data.id) {
        const { error } = await supabase
          .from("announcements")
          .update({ title: data.title, content: data.content, link_url: data.link_url || null, is_active: data.is_active })
          .eq("id", data.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("announcements")
          .insert({ title: data.title, content: data.content, link_url: data.link_url || null, is_active: data.is_active });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-announcements"] });
      toast.success(editingAnnouncement ? "Anúncio atualizado!" : "Anúncio criado!");
      closeDialog();
    },
    onError: () => toast.error("Erro ao salvar anúncio"),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("announcements").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-announcements"] });
      toast.success("Anúncio excluído!");
    },
    onError: () => toast.error("Erro ao excluir anúncio"),
  });

  const toggleMutation = useMutation({
    mutationFn: async ({ id, is_active }: { id: string; is_active: boolean }) => {
      const { error } = await supabase.from("announcements").update({ is_active }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-announcements"] });
      toast.success("Status atualizado!");
    },
  });

  const openDialog = (announcement?: any) => {
    if (announcement) {
      setEditingAnnouncement(announcement);
      setFormData({ title: announcement.title, content: announcement.content, link_url: announcement.link_url || "", is_active: announcement.is_active });
    } else {
      setEditingAnnouncement(null);
      setFormData({ title: "", content: "", link_url: "", is_active: true });
    }
    setIsDialogOpen(true);
  };

  const closeDialog = () => {
    setIsDialogOpen(false);
    setEditingAnnouncement(null);
    setFormData({ title: "", content: "", link_url: "", is_active: true });
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle className="flex items-center gap-2">
            <Megaphone className="h-5 w-5" />
            Anúncios Globais
          </CardTitle>
          <CardDescription>Comunicados exibidos para todos os usuários da plataforma</CardDescription>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={() => openDialog()}><Plus className="h-4 w-4 mr-2" />Novo Anúncio</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editingAnnouncement ? "Editar Anúncio" : "Novo Anúncio"}</DialogTitle>
              <DialogDescription>Preencha os dados do anúncio global</DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label>Título *</Label>
                <Input value={formData.title} onChange={(e) => setFormData({ ...formData, title: e.target.value })} placeholder="Título do anúncio" />
              </div>
              <div>
                <Label>Conteúdo *</Label>
                <Textarea value={formData.content} onChange={(e) => setFormData({ ...formData, content: e.target.value })} placeholder="Conteúdo do anúncio" rows={4} />
              </div>
              <div>
                <Label>Link (opcional)</Label>
                <Input value={formData.link_url} onChange={(e) => setFormData({ ...formData, link_url: e.target.value })} placeholder="https://..." />
              </div>
              <div className="flex items-center gap-2">
                <Switch checked={formData.is_active} onCheckedChange={(checked) => setFormData({ ...formData, is_active: checked })} />
                <Label>Ativo</Label>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={closeDialog}>Cancelar</Button>
              <Button onClick={() => saveMutation.mutate({ ...formData, id: editingAnnouncement?.id })} disabled={!formData.title || !formData.content || saveMutation.isPending}>
                {saveMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                Salvar
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin" /></div>
        ) : announcements?.length === 0 ? (
          <p className="text-center text-muted-foreground py-8">Nenhum anúncio cadastrado</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Título</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Criado em</TableHead>
                <TableHead className="text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {announcements?.map((ann) => (
                <TableRow key={ann.id}>
                  <TableCell className="font-medium">{ann.title}</TableCell>
                  <TableCell>
                    <Switch checked={ann.is_active ?? false} onCheckedChange={(checked) => toggleMutation.mutate({ id: ann.id, is_active: checked })} />
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {format(new Date(ann.created_at!), "dd/MM/yyyy", { locale: ptBR })}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="icon" onClick={() => openDialog(ann)}><Pencil className="h-4 w-4" /></Button>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="ghost" size="icon"><Trash2 className="h-4 w-4 text-destructive" /></Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Excluir anúncio?</AlertDialogTitle>
                          <AlertDialogDescription>Esta ação não pode ser desfeita.</AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancelar</AlertDialogCancel>
                          <AlertDialogAction onClick={() => deleteMutation.mutate(ann.id)}>Excluir</AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
};

// ============ CITIES TAB ============
const CitiesTab = () => {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");

  const { data: cities, isLoading } = useQuery({
    queryKey: ["admin-cities"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("marketplace_cities")
        .select("*")
        .order("stores_count", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const toggleMutation = useMutation({
    mutationFn: async ({ id, is_active }: { id: string; is_active: boolean }) => {
      const { error } = await supabase.from("marketplace_cities").update({ is_active }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-cities"] });
      toast.success("Status atualizado!");
    },
  });

  const filteredCities = cities?.filter((city) => 
    city.name.toLowerCase().includes(search.toLowerCase()) ||
    city.state?.toLowerCase().includes(search.toLowerCase())
  );

  const exportPDF = () => {
    if (!cities) return;
    exportCitiesToPDF(cities, `cidades-marketplace-${format(new Date(), "yyyy-MM-dd")}.pdf`);
    toast.success("PDF gerado com sucesso!");
  };

  const totalStores = cities?.reduce((acc, c) => acc + (c.stores_count || 0), 0) || 0;
  const activeCities = cities?.filter((c) => c.is_active).length || 0;

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col sm:flex-row justify-between gap-4">
          <div>
            <CardTitle className="flex items-center gap-2">
              <MapPin className="h-5 w-5" />
              Cidades do Marketplace
            </CardTitle>
            <CardDescription>Gerencie as cidades disponíveis no marketplace</CardDescription>
          </div>
          <div className="flex gap-2">
            <Badge variant="secondary" className="h-8 px-3">{cities?.length || 0} cidades</Badge>
            <Badge variant="secondary" className="h-8 px-3">{totalStores} lojas</Badge>
          </div>
        </div>
        <div className="flex gap-2 mt-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Buscar cidade ou estado..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-10" />
          </div>
          <Button variant="outline" onClick={exportPDF}><FileText className="h-4 w-4 mr-2" />Exportar PDF</Button>
        </div>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin" /></div>
        ) : filteredCities?.length === 0 ? (
          <p className="text-center text-muted-foreground py-8">Nenhuma cidade encontrada</p>
        ) : (
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Cidade</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead className="text-center">Lojas</TableHead>
                  <TableHead className="text-center">Ativo</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredCities?.map((city) => (
                  <TableRow key={city.id}>
                    <TableCell className="font-medium">{city.name}</TableCell>
                    <TableCell className="text-muted-foreground">{city.state || "-"}</TableCell>
                    <TableCell className="text-center">
                      <Badge variant={city.stores_count && city.stores_count > 0 ? "default" : "secondary"}>
                        {city.stores_count || 0}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-center">
                      <Switch 
                        checked={city.is_active ?? false} 
                        onCheckedChange={(checked) => toggleMutation.mutate({ id: city.id, is_active: checked })} 
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
        <div className="flex gap-4 mt-4 text-sm text-muted-foreground">
          <span className="flex items-center gap-1"><CheckCircle className="h-4 w-4 text-green-500" />{activeCities} ativas</span>
          <span className="flex items-center gap-1"><XCircle className="h-4 w-4 text-red-500" />{(cities?.length || 0) - activeCities} inativas</span>
        </div>
      </CardContent>
    </Card>
  );
};

// ============ PLATFORM TAB ============
const PlatformTab = () => {
  const { data: stats, isLoading } = useQuery({
    queryKey: ["platform-stats"],
    queryFn: async () => {
      const [stores, products, orders, customers] = await Promise.all([
        supabase.from("stores").select("id", { count: "exact", head: true }),
        supabase.from("products").select("id", { count: "exact", head: true }),
        supabase.from("orders").select("id", { count: "exact", head: true }),
        supabase.from("customers").select("id", { count: "exact", head: true }),
      ]);
      return {
        stores: stores.count || 0,
        products: products.count || 0,
        orders: orders.count || 0,
        customers: customers.count || 0,
      };
    },
  });

  const businessSegments = [
    "Moda e Acessórios", "Eletrônicos", "Casa e Decoração", "Alimentos e Bebidas",
    "Beleza e Cosméticos", "Esportes", "Livros e Papelaria", "Brinquedos",
    "Pet Shop", "Saúde e Bem-estar", "Automotivo", "Serviços", "Outros"
  ];

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings2 className="h-5 w-5" />
            Informações da Plataforma
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label className="text-muted-foreground">Nome da Plataforma</Label>
              <p className="font-medium">Vitrine Digital</p>
            </div>
            <div>
              <Label className="text-muted-foreground">Versão</Label>
              <p className="font-medium">1.0.0</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <HardDrive className="h-5 w-5" />
            Estatísticas Globais
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex justify-center py-4"><Loader2 className="h-6 w-6 animate-spin" /></div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="text-center p-4 rounded-lg bg-muted/50">
                <p className="text-2xl font-bold">{stats?.stores}</p>
                <p className="text-sm text-muted-foreground">Lojas</p>
              </div>
              <div className="text-center p-4 rounded-lg bg-muted/50">
                <p className="text-2xl font-bold">{stats?.products}</p>
                <p className="text-sm text-muted-foreground">Produtos</p>
              </div>
              <div className="text-center p-4 rounded-lg bg-muted/50">
                <p className="text-2xl font-bold">{stats?.orders}</p>
                <p className="text-sm text-muted-foreground">Pedidos</p>
              </div>
              <div className="text-center p-4 rounded-lg bg-muted/50">
                <p className="text-2xl font-bold">{stats?.customers}</p>
                <p className="text-sm text-muted-foreground">Clientes</p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Image className="h-5 w-5" />
            Configurações de Upload
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label className="text-muted-foreground">Tamanho Máximo</Label>
              <p className="font-medium">2 MB</p>
            </div>
            <div>
              <Label className="text-muted-foreground">Formatos Aceitos</Label>
              <p className="font-medium">JPEG, PNG, WebP, GIF</p>
            </div>
            <div>
              <Label className="text-muted-foreground">Compressão Automática</Label>
              <Badge variant="default">Ativa (WebP)</Badge>
            </div>
            <div>
              <Label className="text-muted-foreground">Resolução Máxima</Label>
              <p className="font-medium">1920 x 1080 px</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Building2 className="h-5 w-5" />
            Segmentos de Negócio
          </CardTitle>
          <CardDescription>Categorias disponíveis para classificação de lojas</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2">
            {businessSegments.map((segment) => (
              <Badge key={segment} variant="outline">{segment}</Badge>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

// ============ SECURITY TAB ============
const SecurityTab = () => {
  const queryClient = useQueryClient();

  const { data: admins, isLoading } = useQuery({
    queryKey: ["admin-users"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("user_roles")
        .select("*")
        .eq("role", "admin");
      if (error) throw error;
      return data;
    },
  });

  const { data: stores } = useQuery({
    queryKey: ["admin-stores-for-security"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("stores")
        .select("user_id, name")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const revokeAdminMutation = useMutation({
    mutationFn: async (userId: string) => {
      const { error } = await supabase
        .from("user_roles")
        .delete()
        .eq("user_id", userId)
        .eq("role", "admin");
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-users"] });
      toast.success("Acesso de admin revogado!");
    },
    onError: () => toast.error("Erro ao revogar acesso"),
  });

  const getStoreName = (userId: string) => {
    const store = stores?.find((s) => s.user_id === userId);
    return store?.name || null;
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5" />
            Administradores da Plataforma
          </CardTitle>
          <CardDescription>Usuários com acesso total ao painel master</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin" /></div>
          ) : admins?.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">Nenhum administrador cadastrado</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>User ID</TableHead>
                  <TableHead>Loja Associada</TableHead>
                  <TableHead>Desde</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {admins?.map((admin) => (
                  <TableRow key={admin.id}>
                    <TableCell className="font-mono text-xs">{admin.user_id.slice(0, 8)}...</TableCell>
                    <TableCell>{getStoreName(admin.user_id) || <span className="text-muted-foreground">-</span>}</TableCell>
                    <TableCell className="text-muted-foreground">
                      {admin.created_at ? format(new Date(admin.created_at), "dd/MM/yyyy", { locale: ptBR }) : "-"}
                    </TableCell>
                    <TableCell className="text-right">
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button variant="ghost" size="sm" className="text-destructive">
                            <Trash2 className="h-4 w-4 mr-1" />Revogar
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Revogar acesso de admin?</AlertDialogTitle>
                            <AlertDialogDescription>
                              O usuário perderá acesso ao Painel Master. Esta ação pode ser revertida adicionando-o novamente.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancelar</AlertDialogCancel>
                            <AlertDialogAction onClick={() => revokeAdminMutation.mutate(admin.user_id)}>
                              Revogar Acesso
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5" />
            Configurações de Segurança
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between p-4 rounded-lg border">
            <div>
              <p className="font-medium">Auto-confirmação de Email</p>
              <p className="text-sm text-muted-foreground">Novos usuários são confirmados automaticamente</p>
            </div>
            <Badge variant="default">Ativo</Badge>
          </div>
          <div className="flex items-center justify-between p-4 rounded-lg border">
            <div>
              <p className="font-medium">Row Level Security (RLS)</p>
              <p className="text-sm text-muted-foreground">Políticas de acesso em todas as tabelas</p>
            </div>
            <Badge variant="default">Ativo</Badge>
          </div>
          <div className="flex items-center justify-between p-4 rounded-lg border">
            <div>
              <p className="font-medium">Cadastro Anônimo</p>
              <p className="text-sm text-muted-foreground">Usuários anônimos não são permitidos</p>
            </div>
            <Badge variant="secondary">Desativado</Badge>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

// ============ EMAIL TAB ============
const EmailTab = () => {
  const [search, setSearch] = useState("");

  const { data: emailLogs, isLoading, refetch } = useQuery({
    queryKey: ["admin-email-logs"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("email_logs")
        .select("*, stores(name)")
        .order("sent_at", { ascending: false })
        .limit(50);
      if (error) throw error;
      return data;
    },
  });

  const filteredLogs = emailLogs?.filter((log) =>
    log.recipient_email.toLowerCase().includes(search.toLowerCase()) ||
    log.email_type.toLowerCase().includes(search.toLowerCase())
  );

  const successCount = emailLogs?.filter((l) => l.status === "sent").length || 0;
  const errorCount = emailLogs?.filter((l) => l.status === "error").length || 0;

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Mail className="h-5 w-5" />
            Configurações de E-mail
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label className="text-muted-foreground">E-mail de Contato</Label>
              <p className="font-medium">contato@vitrinedigital.com.br</p>
            </div>
            <div>
              <Label className="text-muted-foreground">E-mail de Suporte</Label>
              <p className="font-medium">suporte@vitrinedigital.com.br</p>
            </div>
            <div>
              <Label className="text-muted-foreground">Serviço de E-mail</Label>
              <Badge variant="default">Resend (Ativo)</Badge>
            </div>
            <div>
              <Label className="text-muted-foreground">Notificações Automáticas</Label>
              <Badge variant="default">Ativo</Badge>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row justify-between gap-4">
            <div>
              <CardTitle>Logs de E-mail</CardTitle>
              <CardDescription>Últimos 50 e-mails enviados pela plataforma</CardDescription>
            </div>
            <div className="flex gap-2">
              <Badge variant="outline" className="h-8 px-3 gap-1">
                <CheckCircle className="h-3 w-3 text-green-500" />{successCount} enviados
              </Badge>
              <Badge variant="outline" className="h-8 px-3 gap-1">
                <XCircle className="h-3 w-3 text-red-500" />{errorCount} erros
              </Badge>
            </div>
          </div>
          <div className="flex gap-2 mt-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Buscar por e-mail ou tipo..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-10" />
            </div>
            <Button variant="outline" size="icon" onClick={() => refetch()}>
              <RefreshCw className="h-4 w-4" />
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin" /></div>
          ) : filteredLogs?.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">Nenhum log encontrado</p>
          ) : (
            <div className="rounded-md border overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Destinatário</TableHead>
                    <TableHead>Tipo</TableHead>
                    <TableHead>Loja</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Data</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredLogs?.map((log) => (
                    <TableRow key={log.id}>
                      <TableCell className="font-medium">{log.recipient_email}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{log.email_type}</Badge>
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {(log.stores as any)?.name || "-"}
                      </TableCell>
                      <TableCell>
                        {log.status === "sent" ? (
                          <Badge variant="default" className="bg-green-500">Enviado</Badge>
                        ) : (
                          <Badge variant="destructive">Erro</Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {log.sent_at ? format(new Date(log.sent_at), "dd/MM HH:mm", { locale: ptBR }) : "-"}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

// ============ MAIN COMPONENT ============
import AuditLogsTab from "@/components/superadmin/AuditLogsTab";

const SuperAdminSettings = () => {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Configurações da Plataforma</h1>
        <p className="text-muted-foreground">Gerencie as configurações globais do Vitrine Digital</p>
      </div>

      <Tabs defaultValue="announcements" className="space-y-6">
        <TabsList className="grid w-full grid-cols-3 sm:grid-cols-6 h-auto">
          <TabsTrigger value="announcements" className="gap-2">
            <Megaphone className="h-4 w-4" />
            <span className="hidden sm:inline">Anúncios</span>
          </TabsTrigger>
          <TabsTrigger value="cities" className="gap-2">
            <MapPin className="h-4 w-4" />
            <span className="hidden sm:inline">Cidades</span>
          </TabsTrigger>
          <TabsTrigger value="platform" className="gap-2">
            <Settings2 className="h-4 w-4" />
            <span className="hidden sm:inline">Plataforma</span>
          </TabsTrigger>
          <TabsTrigger value="security" className="gap-2">
            <Shield className="h-4 w-4" />
            <span className="hidden sm:inline">Segurança</span>
          </TabsTrigger>
          <TabsTrigger value="email" className="gap-2">
            <Mail className="h-4 w-4" />
            <span className="hidden sm:inline">E-mail</span>
          </TabsTrigger>
          <TabsTrigger value="audit" className="gap-2">
            <FileText className="h-4 w-4" />
            <span className="hidden sm:inline">Logs</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="announcements"><AnnouncementsTab /></TabsContent>
        <TabsContent value="cities"><CitiesTab /></TabsContent>
        <TabsContent value="platform"><PlatformTab /></TabsContent>
        <TabsContent value="security"><SecurityTab /></TabsContent>
        <TabsContent value="email"><EmailTab /></TabsContent>
        <TabsContent value="audit"><AuditLogsTab /></TabsContent>
      </Tabs>
    </div>
  );
};

export default SuperAdminSettings;
