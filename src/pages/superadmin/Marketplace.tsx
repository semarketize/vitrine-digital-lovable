import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { 
  LayoutGrid, 
  Plus, 
  Pencil, 
  Trash2, 
  Eye, 
  EyeOff,
  Store,
  BarChart3,
  Palette,
  Link2,
  Search,
  RefreshCw,
  GripVertical,
  AlertCircle
} from "lucide-react";
import { CategoryDialog } from "@/components/superadmin/marketplace/CategoryDialog";
import { IconPicker, getIconComponent } from "@/components/superadmin/marketplace/IconPicker";
import { MarketplaceCategoryTree } from "@/components/superadmin/marketplace/MarketplaceCategoryTree";
import { CategoryTreeNode } from "@/components/superadmin/marketplace/MarketplaceCategoryTreeItem";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Legend } from "recharts";

interface Category {
  id: string;
  name: string;
  label: string;
  slug: string;
  icon: string;
  color: string;
  description: string | null;
  order_position: number;
  is_active: boolean;
  show_in_carousel: boolean;
  stores_count: number;
  parent_category_id: string | null;
  level: number;
  display_type?: string;
  image_url?: string | null;
}

const SuperAdminMarketplace = () => {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState("categories");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [categoryToDelete, setCategoryToDelete] = useState<Category | null>(null);
  const [storeFilter, setStoreFilter] = useState<string>("all");
  const [storeSearch, setStoreSearch] = useState("");
  const [parentCategoryId, setParentCategoryId] = useState<string | null>(null);
  const [parentCategoryName, setParentCategoryName] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<"tree" | "grid">("tree");

  // Fetch categories
  const { data: categories, isLoading: loadingCategories } = useQuery({
    queryKey: ["marketplace-categories-admin"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("marketplace_categories")
        .select("*")
        .order("order_position");
      if (error) throw error;
      return data as Category[];
    },
  });

  // Fetch stores for association tab
  const { data: stores, isLoading: loadingStores } = useQuery({
    queryKey: ["stores-for-categories"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("stores")
        .select("id, name, slug, business_segment, city, is_blocked")
        .order("name");
      if (error) throw error;
      return data;
    },
  });

  // Toggle active mutation
  const toggleActiveMutation = useMutation({
    mutationFn: async ({ id, is_active }: { id: string; is_active: boolean }) => {
      const { error } = await supabase
        .from("marketplace_categories")
        .update({ is_active })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["marketplace-categories-admin"] });
      toast.success("Status atualizado");
    },
    onError: () => {
      toast.error("Erro ao atualizar status");
    },
  });

  // Toggle carousel visibility mutation
  const toggleCarouselMutation = useMutation({
    mutationFn: async ({ id, show_in_carousel }: { id: string; show_in_carousel: boolean }) => {
      const { error } = await supabase
        .from("marketplace_categories")
        .update({ show_in_carousel })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["marketplace-categories-admin"] });
      toast.success("Visibilidade atualizada");
    },
    onError: () => {
      toast.error("Erro ao atualizar visibilidade");
    },
  });

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("marketplace_categories")
        .delete()
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["marketplace-categories-admin"] });
      toast.success("Categoria excluída");
      setDeleteDialogOpen(false);
      setCategoryToDelete(null);
    },
    onError: () => {
      toast.error("Erro ao excluir categoria");
    },
  });

  // Update store segment mutation
  const updateStoreMutation = useMutation({
    mutationFn: async ({ storeId, segment }: { storeId: string; segment: string | null }) => {
      const { error } = await supabase
        .from("stores")
        .update({ business_segment: segment })
        .eq("id", storeId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["stores-for-categories"] });
      queryClient.invalidateQueries({ queryKey: ["marketplace-categories-admin"] });
      toast.success("Categoria da loja atualizada");
    },
    onError: () => {
      toast.error("Erro ao atualizar categoria");
    },
  });

  // Refresh counts mutation
  const refreshCountsMutation = useMutation({
    mutationFn: async () => {
      // Refresh all category counts
      const { data: cats } = await supabase
        .from("marketplace_categories")
        .select("id, name");
      
      if (cats) {
        for (const cat of cats) {
          if (cat.name === "all") {
            const { count } = await supabase
              .from("stores")
              .select("*", { count: "exact", head: true })
              .or("is_blocked.eq.false,is_blocked.is.null");
            
            await supabase
              .from("marketplace_categories")
              .update({ stores_count: count || 0 })
              .eq("id", cat.id);
          } else {
            const { count } = await supabase
              .from("stores")
              .select("*", { count: "exact", head: true })
              .eq("business_segment", cat.name)
              .or("is_blocked.eq.false,is_blocked.is.null");
            
            await supabase
              .from("marketplace_categories")
              .update({ stores_count: count || 0 })
              .eq("id", cat.id);
          }
        }
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["marketplace-categories-admin"] });
      toast.success("Contagens atualizadas");
    },
    onError: () => {
      toast.error("Erro ao atualizar contagens");
    },
  });

  const handleEdit = (category: Category | CategoryTreeNode) => {
    setSelectedCategory(category as Category);
    setParentCategoryId(null);
    setParentCategoryName(null);
    setDialogOpen(true);
  };

  const handleCreate = () => {
    setSelectedCategory(null);
    setParentCategoryId(null);
    setParentCategoryName(null);
    setDialogOpen(true);
  };

  const handleAddSubcategory = (parentCategory: Category | CategoryTreeNode) => {
    setSelectedCategory(null);
    setParentCategoryId(parentCategory.id);
    setParentCategoryName(parentCategory.label);
    setDialogOpen(true);
  };

  const handleDelete = (category: Category | CategoryTreeNode) => {
    setCategoryToDelete(category as Category);
    setDeleteDialogOpen(true);
  };

  const filteredStores = stores?.filter((store) => {
    const matchesFilter = storeFilter === "all" 
      ? true 
      : storeFilter === "uncategorized" 
        ? !store.business_segment
        : store.business_segment === storeFilter;
    
    const matchesSearch = store.name.toLowerCase().includes(storeSearch.toLowerCase()) ||
      store.slug.toLowerCase().includes(storeSearch.toLowerCase());
    
    return matchesFilter && matchesSearch;
  });

  // Stats data
  const chartData = categories
    ?.filter(c => c.name !== "all" && c.stores_count > 0)
    .map(c => ({
      name: c.label,
      value: c.stores_count,
      color: c.color,
    })) || [];

  const emptyCategories = categories?.filter(c => c.name !== "all" && c.stores_count === 0) || [];
  const totalStores = stores?.filter(s => !s.is_blocked).length || 0;
  const uncategorizedStores = stores?.filter(s => !s.business_segment && !s.is_blocked).length || 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <LayoutGrid className="h-6 w-6 text-primary" />
          Gestão do Marketplace
        </h1>
        <p className="text-muted-foreground">
          Gerencie categorias, aparência e configurações do marketplace
        </p>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-4 lg:w-auto lg:inline-grid">
          <TabsTrigger value="categories" className="gap-2">
            <LayoutGrid className="h-4 w-4" />
            <span className="hidden sm:inline">Categorias</span>
          </TabsTrigger>
          <TabsTrigger value="appearance" className="gap-2">
            <Palette className="h-4 w-4" />
            <span className="hidden sm:inline">Aparência</span>
          </TabsTrigger>
          <TabsTrigger value="association" className="gap-2">
            <Link2 className="h-4 w-4" />
            <span className="hidden sm:inline">Associação</span>
          </TabsTrigger>
          <TabsTrigger value="stats" className="gap-2">
            <BarChart3 className="h-4 w-4" />
            <span className="hidden sm:inline">Estatísticas</span>
          </TabsTrigger>
        </TabsList>

        {/* Categories Tab */}
        <TabsContent value="categories" className="space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2">
              <Button onClick={handleCreate} className="gap-2">
                <Plus className="h-4 w-4" />
                Nova Categoria Principal
              </Button>
              <div className="flex items-center border rounded-lg p-1">
                <Button
                  variant={viewMode === "tree" ? "secondary" : "ghost"}
                  size="sm"
                  className="h-7 px-2"
                  onClick={() => setViewMode("tree")}
                >
                  Árvore
                </Button>
                <Button
                  variant={viewMode === "grid" ? "secondary" : "ghost"}
                  size="sm"
                  className="h-7 px-2"
                  onClick={() => setViewMode("grid")}
                >
                  Grade
                </Button>
              </div>
            </div>
            <Button
              variant="outline"
              onClick={() => refreshCountsMutation.mutate()}
              disabled={refreshCountsMutation.isPending}
              className="gap-2"
            >
              <RefreshCw className={`h-4 w-4 ${refreshCountsMutation.isPending ? 'animate-spin' : ''}`} />
              Atualizar Contagens
            </Button>
          </div>

          {viewMode === "tree" ? (
            <Card>
              <CardContent className="p-4">
                <MarketplaceCategoryTree
                  categories={(categories || []) as CategoryTreeNode[]}
                  isLoading={loadingCategories}
                  onEdit={handleEdit}
                  onDelete={handleDelete}
                  onAddSubcategory={handleAddSubcategory}
                />
              </CardContent>
            </Card>
          ) : loadingCategories ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {[...Array(8)].map((_, i) => (
                <Skeleton key={i} className="h-48" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {categories?.map((category) => {
                const IconComponent = getIconComponent(category.icon);
                return (
                  <Card key={category.id} className={`relative ${!category.is_active ? 'opacity-60' : ''}`}>
                    <CardHeader className="pb-2">
                      <div className="flex items-start justify-between">
                        <div
                          className="w-12 h-12 rounded-full flex items-center justify-center"
                          style={{ backgroundColor: category.color }}
                        >
                          <IconComponent className="h-6 w-6 text-white" />
                        </div>
                        <div className="flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => handleAddSubcategory(category)}
                            title="Adicionar subcategoria"
                          >
                            <Plus className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => handleEdit(category)}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          {category.name !== "all" && (
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 text-destructive hover:text-destructive"
                              onClick={() => handleDelete(category)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          )}
                        </div>
                      </div>
                      <CardTitle className="text-base">{category.label}</CardTitle>
                      <CardDescription className="text-xs">
                        {category.name} • {category.stores_count} {category.stores_count === 1 ? 'loja' : 'lojas'}
                        {category.level > 0 && ` • Nível ${category.level}`}
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">Ativo</span>
                        <Switch
                          checked={category.is_active}
                          onCheckedChange={(checked) => 
                            toggleActiveMutation.mutate({ id: category.id, is_active: checked })
                          }
                        />
                      </div>
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">No Carrossel</span>
                        <Switch
                          checked={category.show_in_carousel}
                          onCheckedChange={(checked) => 
                            toggleCarouselMutation.mutate({ id: category.id, show_in_carousel: checked })
                          }
                        />
                      </div>
                      <div className="flex items-center gap-2 pt-2 border-t flex-wrap">
                        <Badge variant="outline" className="text-xs">
                          Ordem: {category.order_position}
                        </Badge>
                        {category.level > 0 && (
                          <Badge variant="secondary" className="text-xs">
                            Nível {category.level}
                          </Badge>
                        )}
                        {category.show_in_carousel ? (
                          <Badge variant="secondary" className="text-xs gap-1">
                            <Eye className="h-3 w-3" /> Visível
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="text-xs gap-1 text-muted-foreground">
                            <EyeOff className="h-3 w-3" /> Oculto
                          </Badge>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </TabsContent>

        {/* Appearance Tab */}
        <TabsContent value="appearance" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Preview do Carrossel</CardTitle>
              <CardDescription>
                Visualização de como as categorias aparecem no marketplace
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="bg-muted/50 rounded-lg p-6 overflow-x-auto">
                <div className="flex gap-4 min-w-max">
                  {categories
                    ?.filter(c => c.is_active && c.show_in_carousel)
                    .sort((a, b) => a.order_position - b.order_position)
                    .map((category) => {
                      const IconComponent = getIconComponent(category.icon);
                      return (
                        <div key={category.id} className="flex flex-col items-center gap-2 min-w-[72px]">
                          <div
                            className="w-14 h-14 rounded-full flex items-center justify-center"
                            style={{ backgroundColor: category.color }}
                          >
                            <IconComponent className="h-6 w-6 text-white" />
                          </div>
                          <span className="text-xs font-medium text-center">{category.label}</span>
                          <span className="text-[10px] text-muted-foreground">
                            {category.stores_count}
                          </span>
                        </div>
                      );
                    })}
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Configurações de Aparência</CardTitle>
              <CardDescription>
                Personalize como as categorias são exibidas (em breve)
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Tamanho dos Ícones</Label>
                  <Select defaultValue="medium" disabled>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="small">Pequeno (48px)</SelectItem>
                      <SelectItem value="medium">Médio (56px)</SelectItem>
                      <SelectItem value="large">Grande (64px)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Estilo dos Badges</Label>
                  <Select defaultValue="circular" disabled>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="circular">Circular</SelectItem>
                      <SelectItem value="rounded">Arredondado</SelectItem>
                      <SelectItem value="square">Quadrado</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <p className="text-sm text-muted-foreground">
                Mais opções de personalização serão adicionadas em breve.
              </p>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Association Tab */}
        <TabsContent value="association" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Associação de Lojas</CardTitle>
              <CardDescription>
                Gerencie a categoria de cada loja no marketplace
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-col sm:flex-row gap-4">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Buscar lojas..."
                    value={storeSearch}
                    onChange={(e) => setStoreSearch(e.target.value)}
                    className="pl-9"
                  />
                </div>
                <Select value={storeFilter} onValueChange={setStoreFilter}>
                  <SelectTrigger className="w-full sm:w-[200px]">
                    <SelectValue placeholder="Filtrar por categoria" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todas as categorias</SelectItem>
                    <SelectItem value="uncategorized">Sem categoria</SelectItem>
                    {categories?.filter(c => c.name !== "all").map((cat) => (
                      <SelectItem key={cat.id} value={cat.name}>{cat.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {uncategorizedStores > 0 && (
                <div className="flex items-center gap-2 p-3 bg-amber-50 dark:bg-amber-950/20 text-amber-700 dark:text-amber-400 rounded-lg">
                  <AlertCircle className="h-4 w-4" />
                  <span className="text-sm">
                    {uncategorizedStores} {uncategorizedStores === 1 ? 'loja está' : 'lojas estão'} sem categoria definida
                  </span>
                </div>
              )}

              <div className="border rounded-lg overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Loja</TableHead>
                      <TableHead>Cidade</TableHead>
                      <TableHead>Categoria</TableHead>
                      <TableHead className="w-[100px]">Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {loadingStores ? (
                      [...Array(5)].map((_, i) => (
                        <TableRow key={i}>
                          <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                          <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                          <TableCell><Skeleton className="h-8 w-40" /></TableCell>
                          <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                        </TableRow>
                      ))
                    ) : filteredStores?.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={4} className="text-center py-8 text-muted-foreground">
                          Nenhuma loja encontrada
                        </TableCell>
                      </TableRow>
                    ) : (
                      filteredStores?.map((store) => (
                        <TableRow key={store.id}>
                          <TableCell>
                            <div>
                              <div className="font-medium">{store.name}</div>
                              <div className="text-xs text-muted-foreground">/{store.slug}</div>
                            </div>
                          </TableCell>
                          <TableCell>{store.city || "-"}</TableCell>
                          <TableCell>
                            <Select
                              value={store.business_segment || "none"}
                              onValueChange={(value) => 
                                updateStoreMutation.mutate({ 
                                  storeId: store.id, 
                                  segment: value === "none" ? null : value 
                                })
                              }
                            >
                              <SelectTrigger className="w-[180px]">
                                <SelectValue placeholder="Selecionar categoria" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="none">Sem categoria</SelectItem>
                                {categories?.filter(c => c.name !== "all").map((cat) => (
                                  <SelectItem key={cat.id} value={cat.name}>{cat.label}</SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </TableCell>
                          <TableCell>
                            {store.is_blocked ? (
                              <Badge variant="destructive">Bloqueada</Badge>
                            ) : (
                              <Badge variant="secondary">Ativa</Badge>
                            )}
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Stats Tab */}
        <TabsContent value="stats" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Total de Lojas
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{totalStores}</div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Categorias Ativas
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {categories?.filter(c => c.is_active && c.name !== "all").length || 0}
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Lojas Sem Categoria
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-amber-600">{uncategorizedStores}</div>
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Distribuição por Categoria</CardTitle>
              </CardHeader>
              <CardContent>
                {chartData.length > 0 ? (
                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                      <Pie
                        data={chartData}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={100}
                        paddingAngle={2}
                        dataKey="value"
                        label={({ name, value }) => `${name}: ${value}`}
                      >
                        {chartData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-[300px] flex items-center justify-center text-muted-foreground">
                    Nenhuma loja categorizada ainda
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Top Categorias</CardTitle>
              </CardHeader>
              <CardContent>
                {chartData.length > 0 ? (
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={chartData.slice(0, 10)} layout="vertical">
                      <XAxis type="number" />
                      <YAxis type="category" dataKey="name" width={100} tick={{ fontSize: 12 }} />
                      <Tooltip />
                      <Bar dataKey="value" name="Lojas">
                        {chartData.slice(0, 10).map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-[300px] flex items-center justify-center text-muted-foreground">
                    Nenhuma loja categorizada ainda
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {emptyCategories.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-amber-600 flex items-center gap-2">
                  <AlertCircle className="h-5 w-5" />
                  Categorias Vazias
                </CardTitle>
                <CardDescription>
                  Estas categorias não possuem lojas associadas
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  {emptyCategories.map((cat) => {
                    const IconComponent = getIconComponent(cat.icon);
                    return (
                      <Badge key={cat.id} variant="outline" className="gap-2 py-1.5">
                        <div
                          className="w-5 h-5 rounded-full flex items-center justify-center"
                          style={{ backgroundColor: cat.color }}
                        >
                          <IconComponent className="h-3 w-3 text-white" />
                        </div>
                        {cat.label}
                      </Badge>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>

      {/* Category Dialog */}
      <CategoryDialog
        open={dialogOpen}
        onOpenChange={(open) => {
          setDialogOpen(open);
          if (!open) {
            setParentCategoryId(null);
            setParentCategoryName(null);
          }
        }}
        category={selectedCategory}
        categories={categories || []}
        parentCategoryId={parentCategoryId}
        parentCategoryName={parentCategoryName}
      />

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir Categoria</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja excluir a categoria "{categoryToDelete?.label}"?
              {categoryToDelete && categoryToDelete.stores_count > 0 && (
                <span className="block mt-2 text-amber-600">
                  ⚠️ Esta categoria possui {categoryToDelete.stores_count} loja(s) associada(s).
                </span>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => categoryToDelete && deleteMutation.mutate(categoryToDelete.id)}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default SuperAdminMarketplace;