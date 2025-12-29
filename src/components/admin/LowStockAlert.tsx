import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { AlertTriangle, Package } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { Badge } from "@/components/ui/badge";

interface LowStockAlertProps {
  storeId: string;
}

export function LowStockAlert({ storeId }: LowStockAlertProps) {
  const navigate = useNavigate();

  const { data: lowStockProducts, isLoading } = useQuery({
    queryKey: ['low-stock-products', storeId],
    queryFn: async () => {
      // Fetch products with low stock
      const { data: products, error: productsError } = await supabase
        .from('products')
        .select('id, name, stock_quantity, low_stock_threshold, current_price')
        .eq('store_id', storeId)
        .not('stock_quantity', 'is', null)
        .eq('is_active', true)
        .order('stock_quantity', { ascending: true });

      if (productsError) throw productsError;
      
      // Filter low stock products locally
      const filteredProducts = (products || []).filter(
        p => p.stock_quantity !== null && p.stock_quantity <= (p.low_stock_threshold || 5)
      ).map(p => ({
        ...p,
        isVariant: false as const,
        editId: p.id,
      }));
      
      // Fetch product variants with low stock
      const { data: variants, error: variantsError } = await supabase
        .from('product_variants')
        .select(`
          id,
          variant_name,
          stock_quantity,
          low_stock_threshold,
          product_id,
          products!inner(id, name, store_id)
        `)
        .eq('products.store_id', storeId)
        .eq('is_active', true)
        .not('stock_quantity', 'is', null);
      
      if (variantsError) {
        console.error('Error fetching variants:', variantsError);
      }
      
      // Filter low stock variants locally
      const filteredVariants = (variants || []).filter(
        v => v.stock_quantity !== null && v.stock_quantity <= (v.low_stock_threshold || 5)
      ).map(v => ({
        id: v.id,
        name: `${(v.products as any)?.name} - ${v.variant_name}`,
        stock_quantity: v.stock_quantity,
        low_stock_threshold: v.low_stock_threshold,
        isVariant: true as const,
        editId: v.product_id,
      }));
      
      // Combine and return
      return {
        products: filteredProducts,
        variants: filteredVariants,
      };
    },
  });

  if (isLoading) {
    return (
      <Card className="shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-orange-500/10 text-orange-600">
              <AlertTriangle className="h-5 w-5" />
            </div>
            Alertas de Estoque
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">Carregando...</p>
        </CardContent>
      </Card>
    );
  }

  // Combine products and variants for display
  const allLowStock = [
    ...(lowStockProducts?.products || []),
    ...(lowStockProducts?.variants || []),
  ];
  
  const outOfStock = allLowStock.filter(p => p.stock_quantity === 0);
  const lowStock = allLowStock.filter(p => p.stock_quantity > 0);

  if (allLowStock.length === 0) {
    return (
      <Card className="shadow-sm hover:shadow-md transition-all duration-200">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-green-500/10 text-green-600">
              <Package className="h-5 w-5" />
            </div>
            Estoque OK
          </CardTitle>
          <CardDescription>
            Todos os produtos têm estoque adequado
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <Card className="shadow-sm hover:shadow-md transition-all duration-200">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <div className="p-2 rounded-xl bg-orange-500/10 text-orange-600">
            <AlertTriangle className="h-5 w-5" />
          </div>
          Alertas de Estoque
        </CardTitle>
        <CardDescription>
          {outOfStock.length} esgotados, {lowStock.length} com estoque baixo
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-2">
        {outOfStock.slice(0, 3).map((item) => (
          <div
            key={item.id}
            className="flex items-center justify-between p-2 rounded-lg border border-destructive/20 bg-destructive/5 hover:bg-destructive/10 transition-colors"
          >
            <div className="flex-1">
              <p className="font-medium text-sm">{item.name}</p>
              <Badge variant="destructive" className="mt-1 shadow-sm">
                Esgotado
              </Badge>
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={() => navigate(`/admin/products?edit=${item.editId}`)}
              className="shadow-sm hover:shadow-md transition-all"
            >
              Editar
            </Button>
          </div>
        ))}
        
        {lowStock.slice(0, 3).map((item) => (
          <div
            key={item.id}
            className="flex items-center justify-between p-2 rounded-lg border border-orange-200 dark:border-orange-900 bg-orange-50 dark:bg-orange-950/20 hover:bg-orange-100 dark:hover:bg-orange-950/30 transition-colors"
          >
            <div className="flex-1">
              <p className="font-medium text-sm">{item.name}</p>
              <Badge variant="secondary" className="mt-1 shadow-sm">
                {item.stock_quantity} restantes
              </Badge>
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={() => navigate(`/admin/products?edit=${item.editId}`)}
              className="shadow-sm hover:shadow-md transition-all"
            >
              Editar
            </Button>
          </div>
        ))}

        {allLowStock.length > 6 && (
          <Button
            variant="ghost"
            className="w-full mt-2"
            onClick={() => navigate('/admin/products?filter=low-stock')}
          >
            Ver todos ({allLowStock.length})
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
