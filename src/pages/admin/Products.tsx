import { useState } from "react";
import { Plus, Search, FolderTree, Package } from "lucide-react";
import { SEOHead } from "@/components/SEOHead";
import { LoadingCard } from "@/components/ui/loading-skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { ProductCard } from "@/components/admin/ProductCard";
import { ProductDialog } from "@/components/admin/ProductDialog";
import { CategoryManager } from "@/components/admin/CategoryManager";
import { FeatureGate } from "@/components/admin/FeatureGate";

export interface DuplicateProductData {
  name: string;
  description: string | null;
  current_price: number;
  original_price: number | null;
  cost_price: number | null;
  category_id: string | null;
  gender: "unisex" | "male" | "female" | null;
  payment_conditions: string | null;
  discount_active: boolean;
  minimum_order_quantity: number;
  has_variants: boolean;
  variant_attribute_types: any[];
  variants: any[];
}

const Products = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isCategoryDialogOpen, setIsCategoryDialogOpen] = useState(false);
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);
  const [duplicateData, setDuplicateData] = useState<DuplicateProductData | null>(null);

  const { data: user } = useQuery({
    queryKey: ["user"],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");
      return user;
    },
  });

  const { data: store } = useQuery({
    queryKey: ["store", user?.id],
    enabled: !!user?.id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("stores")
        .select("*")
        .eq("user_id", user!.id)
        .maybeSingle();
      
      if (error) throw error;
      return data;
    },
  });

  const { data: products, refetch, isLoading: isLoadingProducts } = useQuery({
    queryKey: ["products", store?.id],
    enabled: !!store?.id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select("*, product_images(*), product_categories(*), product_category_relations(category_id)")
        .eq("store_id", store!.id)
        .order("created_at", { ascending: false });
      
      if (error) throw error;
      return data;
    },
  });

  const { data: categories, refetch: refetchCategories } = useQuery({
    queryKey: ["categories", store?.id],
    enabled: !!store?.id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("product_categories")
        .select("*")
        .eq("store_id", store!.id)
        .order("order_position");
      
      if (error) throw error;
      return data;
    },
  });

  const filteredProducts = products?.filter((product) => {
    const matchesSearch = product.name.toLowerCase().includes(searchQuery.toLowerCase());
    // Check both legacy category_id and new product_category_relations
    const matchesCategory = categoryFilter === "all" || 
      product.category_id === categoryFilter ||
      product.product_category_relations?.some((r: any) => r.category_id === categoryFilter);
    return matchesSearch && matchesCategory;
  });

  const handleDuplicate = async (product: any) => {
    // Fetch variants if product has variants
    let variants: any[] = [];
    if (product.has_variants) {
      const { data: variantsData } = await supabase
        .from("product_variants")
        .select("*")
        .eq("product_id", product.id)
        .order("order_position");
      
      if (variantsData) {
        // Map variants with new SKUs
        variants = variantsData.map((v: any) => ({
          sku: `${v.sku?.split('-')[0] || 'VAR'}-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
          variant_name: v.variant_name,
          attributes: v.attributes,
          stock_quantity: null, // Reset stock
          price_adjustment: v.price_adjustment || 0,
          image_url: null, // Don't copy variant images
          is_active: true,
          track_stock: false,
        }));
      }
    }

    const duplicateProductData: DuplicateProductData = {
      name: `Cópia de ${product.name}`,
      description: product.description,
      current_price: product.current_price,
      original_price: product.original_price,
      cost_price: product.cost_price,
      category_id: product.category_id,
      gender: product.gender,
      payment_conditions: product.payment_conditions,
      discount_active: product.discount_active || false,
      minimum_order_quantity: product.minimum_order_quantity || 1,
      has_variants: product.has_variants || false,
      variant_attribute_types: product.variant_attribute_types || [],
      variants,
    };

    setDuplicateData(duplicateProductData);
    setSelectedProductId(null);
    setIsDialogOpen(true);
  };

  const handleDialogClose = (open: boolean) => {
    setIsDialogOpen(open);
    if (!open) {
      setDuplicateData(null);
      setSelectedProductId(null);
    }
  };

  const activeProducts = products?.filter((p) => p.is_active).length || 0;
  const inactiveProducts = products?.filter((p) => !p.is_active).length || 0;
  const lowStockProducts = products?.filter((p) => p.stock_quantity !== null && p.stock_quantity < 5).length || 0;

  return (
    <FeatureGate 
      feature="own_store" 
      featureLabel="Catálogo de Produtos"
      description="Cadastre produtos com variantes, estoque e imagens para sua vitrine online."
      benefits={["Produtos ilimitados", "Gestão de estoque", "Variantes (cor, tamanho)", "Imagens múltiplas"]}
    >
    <div className="space-y-6">
      <SEOHead
        title="Produtos - Admin"
        description="Gerencie o catálogo da sua loja"
        noindex={true}
      />
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
            <span className="text-gradient-primary">Produtos</span>
          </h1>
          <p className="text-muted-foreground text-sm mt-1">Gerencie o catálogo da sua loja</p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row w-full sm:w-auto">
          <Button variant="outline" onClick={() => setIsCategoryDialogOpen(true)} className="w-full sm:w-auto shadow-sm hover:shadow-md transition-all">
            <FolderTree className="mr-2 h-4 w-4" />
            Gerenciar Categorias
          </Button>
          <Button onClick={() => { setSelectedProductId(null); setIsDialogOpen(true); }} className="w-full sm:w-auto shadow-sm hover:shadow-md transition-all">
            <Plus className="mr-2 h-4 w-4" />
            Novo Produto
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <Card className="group p-6 hover:shadow-md transition-all duration-200 hover:-translate-y-0.5">
          <div className="flex items-center justify-between mb-3">
            <div className="p-2.5 rounded-xl bg-blue-500/10 text-blue-600 group-hover:bg-blue-500 group-hover:text-white transition-colors">
              <Package className="w-5 h-5" />
            </div>
          </div>
          <div className="text-sm font-medium text-muted-foreground">Total de Produtos</div>
          <div className="text-3xl font-bold tracking-tight mt-1">{products?.length || 0}</div>
        </Card>
        <Card className="group p-6 hover:shadow-md transition-all duration-200 hover:-translate-y-0.5">
          <div className="flex items-center justify-between mb-3">
            <div className="p-2.5 rounded-xl bg-green-500/10 text-green-600 group-hover:bg-green-500 group-hover:text-white transition-colors">
              <Package className="w-5 h-5" />
            </div>
          </div>
          <div className="text-sm font-medium text-muted-foreground">Produtos Ativos</div>
          <div className="text-3xl font-bold tracking-tight mt-1 text-green-600">{activeProducts}</div>
        </Card>
        <Card className="group p-6 hover:shadow-md transition-all duration-200 hover:-translate-y-0.5">
          <div className="flex items-center justify-between mb-3">
            <div className="p-2.5 rounded-xl bg-gray-500/10 text-gray-500 group-hover:bg-gray-500 group-hover:text-white transition-colors">
              <Package className="w-5 h-5" />
            </div>
          </div>
          <div className="text-sm font-medium text-muted-foreground">Produtos Inativos</div>
          <div className="text-3xl font-bold tracking-tight mt-1 text-muted-foreground">{inactiveProducts}</div>
        </Card>
        <Card className="group p-6 hover:shadow-md transition-all duration-200 hover:-translate-y-0.5">
          <div className="flex items-center justify-between mb-3">
            <div className="p-2.5 rounded-xl bg-amber-500/10 text-amber-600 group-hover:bg-amber-500 group-hover:text-white transition-colors">
              <Package className="w-5 h-5" />
            </div>
          </div>
          <div className="text-sm font-medium text-muted-foreground">Estoque Baixo</div>
          <div className="text-3xl font-bold tracking-tight mt-1 text-amber-600">{lowStockProducts}</div>
        </Card>
      </div>

      <div className="flex gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Buscar produtos..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>
        <Select value={categoryFilter} onValueChange={setCategoryFilter}>
          <SelectTrigger className="w-[200px]">
            <SelectValue placeholder="Categoria" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todas</SelectItem>
            {categories?.map((cat) => (
              <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {isLoadingProducts ? (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <LoadingCard key={i} />
          ))}
        </div>
      ) : filteredProducts && filteredProducts.length > 0 ? (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filteredProducts.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              onEdit={() => { setDuplicateData(null); setSelectedProductId(product.id); setIsDialogOpen(true); }}
              onDuplicate={() => handleDuplicate(product)}
              onRefetch={refetch}
            />
          ))}
        </div>
      ) : (
        <EmptyState
          icon={Package}
          title="Nenhum produto cadastrado"
          description="Adicione seu primeiro produto para começar a vender."
          action={
            <Button onClick={() => { setSelectedProductId(null); setIsDialogOpen(true); }}>
              <Plus className="mr-2 h-4 w-4" />
              Adicionar Primeiro Produto
            </Button>
          }
        />
      )}

      <ProductDialog
        open={isDialogOpen}
        onOpenChange={handleDialogClose}
        productId={selectedProductId}
        storeId={store?.id}
        onSuccess={refetch}
        duplicateData={duplicateData}
      />

      <CategoryManager
        open={isCategoryDialogOpen}
        onOpenChange={setIsCategoryDialogOpen}
        storeId={store?.id}
        onSuccess={refetchCategories}
      />
    </div>
    </FeatureGate>
  );
};

export default Products;