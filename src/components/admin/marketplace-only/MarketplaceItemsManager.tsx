import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Plus, Package, Wrench, Pencil, Trash2, Image as ImageIcon,
  Sparkles, MoreVertical, Link2
} from "lucide-react";
import { useMarketplaceProfile, MarketplaceItem } from "@/hooks/useMarketplaceProfile";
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

interface MarketplaceItemsManagerProps {
  profileId?: string;
  businessType: string;
}

export function MarketplaceItemsManager({ profileId, businessType }: MarketplaceItemsManagerProps) {
  const { items, deleteItem } = useMarketplaceProfile();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<MarketplaceItem | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const isService = businessType === 'service';
  const itemLabel = isService ? 'Serviço' : 'Produto';
  const itemsLabel = isService ? 'Serviços' : 'Produtos';

  const handleEdit = (item: MarketplaceItem) => {
    setEditingItem(item);
    setDialogOpen(true);
  };

  const handleDelete = async () => {
    if (deleteId) {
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

  return (
    <>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-lg flex items-center gap-2">
              {isService ? <Wrench className="w-5 h-5" /> : <Package className="w-5 h-5" />}
              Meus {itemsLabel}
            </CardTitle>
            <CardDescription>
              Gerencie os {itemsLabel.toLowerCase()} que aparecem no marketplace
            </CardDescription>
          </div>
          <Button onClick={() => { setEditingItem(null); setDialogOpen(true); }}>
            <Plus className="w-4 h-4 mr-2" />
            Adicionar {itemLabel}
          </Button>
        </CardHeader>
        <CardContent>
          {!items || items.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <Package className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p className="font-medium">Nenhum {itemLabel.toLowerCase()} cadastrado</p>
              <p className="text-sm mt-1">
                Adicione {itemsLabel.toLowerCase()} para exibir no marketplace
              </p>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((item) => (
                <div
                  key={item.id}
                  className={`relative group border rounded-xl overflow-hidden transition-shadow hover:shadow-md ${
                    !item.is_active ? 'opacity-60' : ''
                  }`}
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
                    
                    {/* Promotion Badge */}
                    {item.is_promotion && item.original_price && (
                      <Badge className="absolute top-2 left-2 bg-orange-500">
                        -{calculateDiscount(item.original_price, item.current_price)}%
                      </Badge>
                    )}

                    {/* Synced from Vitrine Badge */}
                    {item.product_id && (
                      <Badge variant="secondary" className="absolute top-2 left-2 gap-1">
                        <Link2 className="w-3 h-3" />
                        Vitrine
                      </Badge>
                    )}

                    {/* Status Badge */}
                    {!item.is_active && (
                      <Badge variant="secondary" className="absolute top-2 right-2">
                        Inativo
                      </Badge>
                    )}

                    {/* Actions Menu - Only show for non-synced items */}
                    {!item.product_id && (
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
                  <div className="p-3">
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

                    {item.is_promotion && (
                      <div className="mt-2 flex items-center gap-1 text-orange-600">
                        <Sparkles className="w-3 h-3" />
                        <span className="text-xs font-medium">Em promoção</span>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Item Dialog */}
      <MarketplaceItemDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        profileId={profileId}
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
  );
}
