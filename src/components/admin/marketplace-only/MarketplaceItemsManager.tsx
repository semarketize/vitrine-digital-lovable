import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Plus, Package, Wrench, Pencil, Trash2, Image as ImageIcon,
  Sparkles, MoreVertical, Link2, Star, Filter, Store, ExternalLink
} from "lucide-react";
import { MarketplaceItem } from "@/hooks/useMarketplaceProfile";
import { MarketplaceItemDialog } from "./MarketplaceItemDialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useNavigate } from "react-router-dom";

interface MarketplaceItemsManagerProps {
  profileId?: string;
  storeId?: string;
  businessType: string;
  items?: MarketplaceItem[];
  deleteItem?: (id: string) => Promise<void>;
}

type FilterType = "all" | "featured" | "promotion" | "synced";

export function MarketplaceItemsManager({ 
  profileId, 
  storeId,
  businessType,
  items = [],
  deleteItem
}: MarketplaceItemsManagerProps) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<MarketplaceItem | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [activeFilter, setActiveFilter] = useState<FilterType>("all");
  const navigate = useNavigate();

  const isService = businessType === 'service';
  const isBoth = businessType === 'both';
  const itemLabel = isService ? 'Serviço' : 'Produto';
  const itemsLabel = isService ? 'Serviços' : isBoth ? 'Itens' : 'Produtos';

  const handleEdit = (item: MarketplaceItem) => {
    setEditingItem(item);
    setDialogOpen(true);
  };

  const handleDelete = async () => {
    if (deleteId && deleteItem) {
      await deleteItem(deleteId);
      setDeleteId(null);
    }
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(price);
  };

  const calculateDiscount = (original: number, current: number) => {
    return Math.round(((original - current) / original) * 100);
  };

  const goToStorefrontProducts = () => {
    navigate('/admin/produtos');
  };

  // Filter items based on active filter
  const filteredItems = items?.filter(item => {
    if (activeFilter === "all") return true;
    if (activeFilter === "featured") return item.is_featured;
    if (activeFilter === "promotion") return item.is_promotion && item.is_active;
    if (activeFilter === "synced") return item.is_synced || item.product_id;
    return true;
  }) || [];

  // Count items for badges
  const allCount = items?.length || 0;
  const featuredCount = items?.filter(i => i.is_featured).length || 0;
  const promotionCount = items?.filter(i => i.is_promotion && i.is_active).length || 0;
  const syncedCount = items?.filter(i => i.is_synced || i.product_id).length || 0;

  return (
    <TooltipProvider>
      <>
        <Card>
          <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <CardTitle className="text-lg flex items-center gap-2">
                {isService ? <Wrench className="w-5 h-5" /> : <Package className="w-5 h-5" />}
                Meu Catálogo
              </CardTitle>
              <CardDescription>
                Gerencie os {itemsLabel.toLowerCase()} que aparecem no marketplace
              </CardDescription>
            </div>
            <Button onClick={() => { setEditingItem(null); setDialogOpen(true); }}>
              <Plus className="w-4 h-4 mr-2" />
              Adicionar
            </Button>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Filter Tabs */}
            <Tabs value={activeFilter} onValueChange={(v) => setActiveFilter(v as FilterType)}>
              <TabsList className="grid w-full grid-cols-4">
                <TabsTrigger value="all" className="gap-1.5">
                  <Filter className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Todos</span>
                  {allCount > 0 && (
                    <Badge variant="secondary" className="ml-1 h-5 px-1.5 text-xs">
                      {allCount}
                    </Badge>
                  )}
                </TabsTrigger>
                <TabsTrigger value="synced" className="gap-1.5">
                  <Link2 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Vitrine</span>
                  {syncedCount > 0 && (
                    <Badge variant="secondary" className="ml-1 h-5 px-1.5 text-xs">
                      {syncedCount}
                    </Badge>
                  )}
                </TabsTrigger>
                <TabsTrigger value="featured" className="gap-1.5">
                  <Star className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Destaque</span>
                  {featuredCount > 0 && (
                    <Badge variant="secondary" className="ml-1 h-5 px-1.5 text-xs">
                      {featuredCount}
                    </Badge>
                  )}
                </TabsTrigger>
                <TabsTrigger value="promotion" className="gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Promoção</span>
                  {promotionCount > 0 && (
                    <Badge variant="secondary" className="ml-1 h-5 px-1.5 text-xs">
                      {promotionCount}
                    </Badge>
                  )}
                </TabsTrigger>
              </TabsList>
            </Tabs>

            {/* Items Grid */}
            {filteredItems.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground border-2 border-dashed rounded-lg">
                <Package className="w-12 h-12 mx-auto mb-4 opacity-50" />
                <p className="font-medium">
                  {activeFilter === "all" 
                    ? `Nenhum ${itemLabel.toLowerCase()} cadastrado`
                    : activeFilter === "featured"
                      ? "Nenhum item em destaque"
                      : activeFilter === "synced"
                        ? "Nenhum item sincronizado da vitrine"
                        : "Nenhum item em promoção"
                  }
                </p>
                <p className="text-sm mt-1">
                  {activeFilter === "all" 
                    ? `Adicione ${itemsLabel.toLowerCase()} para exibir no marketplace`
                    : activeFilter === "synced"
                      ? "Produtos em promoção da vitrine aparecem automaticamente aqui"
                      : "Marque itens como destaque ou promoção ao editá-los"
                  }
                </p>
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {filteredItems.map((item) => {
                  const isSynced = item.product_id || item.is_synced;
                  
                  return (
                    <div
                      key={item.id}
                      className={`relative group border rounded-xl overflow-hidden transition-all hover:shadow-md ${
                        !item.is_active ? 'opacity-60' : ''
                      } ${isSynced ? 'border-blue-200 dark:border-blue-800 ring-1 ring-blue-100 dark:ring-blue-900/50' : ''}`}
                    >
                      {/* Image */}
                      <div className="aspect-square bg-muted relative">
                        {item.images && item.images.length > 0 ? (
                          <img
                            src={item.images[0]}
                            alt={item.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <ImageIcon className="w-10 h-10 text-muted-foreground/50" />
                          </div>
                        )}
                        
                        {/* Badges Stack */}
                        <div className="absolute top-2 left-2 flex flex-col gap-1">
                          {/* Synced from Vitrine Badge - More prominent */}
                          {isSynced && (
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Badge className="gap-1 bg-blue-500 hover:bg-blue-600 text-white cursor-help shadow-sm">
                                  <Store className="w-3 h-3" />
                                  Sincronizado da Vitrine
                                </Badge>
                              </TooltipTrigger>
                              <TooltipContent className="max-w-xs">
                                <p className="text-sm">
                                  Este item vem da sua vitrine. Para editá-lo, acesse a área de Produtos.
                                </p>
                              </TooltipContent>
                            </Tooltip>
                          )}

                          {/* Promotion Badge */}
                          {item.is_promotion && item.original_price && (
                            <Badge className="bg-orange-500 text-white">
                              -{calculateDiscount(item.original_price, item.current_price)}%
                            </Badge>
                          )}

                          {/* Featured Badge */}
                          {item.is_featured && (
                            <Badge className="bg-amber-500 text-white gap-1">
                              <Star className="w-3 h-3" />
                              Destaque
                            </Badge>
                          )}
                        </div>

                        {/* Status Badge */}
                        {!item.is_active && (
                          <Badge variant="secondary" className="absolute top-2 right-2">
                            Inativo
                          </Badge>
                        )}

                        {/* Actions - Different for synced vs non-synced items */}
                        {isSynced ? (
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button
                                variant="secondary"
                                size="icon"
                                className="absolute bottom-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity"
                                onClick={goToStorefrontProducts}
                              >
                                <ExternalLink className="w-4 h-4" />
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>
                              Editar na Vitrine
                            </TooltipContent>
                          </Tooltip>
                        ) : (
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button
                                variant="secondary"
                                size="icon"
                                className="absolute bottom-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity"
                              >
                                <MoreVertical className="w-4 h-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onClick={() => handleEdit(item)}>
                                <Pencil className="w-4 h-4 mr-2" />
                                Editar
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => setDeleteId(item.id)}
                                className="text-destructive"
                              >
                                <Trash2 className="w-4 h-4 mr-2" />
                                Excluir
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        )}
                      </div>

                      {/* Info */}
                      <div className={`p-3 ${isSynced ? 'bg-blue-50/50 dark:bg-blue-950/20' : ''}`}>
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex-1 min-w-0">
                            <h3 className="font-medium truncate">{item.name}</h3>
                            {item.category && (
                              <p className="text-xs text-muted-foreground">{item.category}</p>
                            )}
                          </div>
                          {item.item_type === 'service' && (
                            <Badge variant="outline" className="shrink-0">
                              <Wrench className="w-3 h-3 mr-1" />
                              Serviço
                            </Badge>
                          )}
                        </div>

                        {/* Price */}
                        <div className="mt-2 flex items-baseline gap-2">
                          <span className="text-lg font-bold text-primary">
                            {formatPrice(item.current_price)}
                          </span>
                          {item.is_promotion && item.original_price && (
                            <span className="text-sm text-muted-foreground line-through">
                              {formatPrice(item.original_price)}
                            </span>
                          )}
                        </div>

                        {/* Tags */}
                        <div className="mt-2 flex flex-wrap gap-1">
                          {item.is_promotion && (
                            <Badge variant="outline" className="text-orange-600 border-orange-200 bg-orange-50 dark:bg-orange-950/30">
                              <Sparkles className="w-3 h-3 mr-1" />
                              Promoção
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Item Dialog */}
        <MarketplaceItemDialog
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          profileId={profileId}
          storeId={storeId}
          editingItem={editingItem}
          businessType={businessType}
        />

        {/* Delete Confirmation */}
        <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Excluir {itemLabel}?</AlertDialogTitle>
              <AlertDialogDescription>
                Esta ação não pode ser desfeita. O {itemLabel.toLowerCase()} será removido permanentemente.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancelar</AlertDialogCancel>
              <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground">
                Excluir
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </>
    </TooltipProvider>
  );
}