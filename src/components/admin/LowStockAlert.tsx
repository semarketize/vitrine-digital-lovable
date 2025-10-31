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
      const { data, error } = await supabase
        .from('products')
        .select('id, name, stock_quantity, low_stock_threshold, current_price')
        .eq('store_id', storeId)
        .not('stock_quantity', 'is', null)
        .eq('is_active', true)
        .order('stock_quantity', { ascending: true });

      if (error) throw error;
      
      // Filter low stock products locally
      const filtered = (data || []).filter(
        p => p.stock_quantity !== null && p.stock_quantity <= (p.low_stock_threshold || 5)
      );
      
      return filtered;
    },
  });

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5" />
            Alertas de Estoque
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">Carregando...</p>
        </CardContent>
      </Card>
    );
  }

  const outOfStock = lowStockProducts?.filter(p => p.stock_quantity === 0) || [];
  const lowStock = lowStockProducts?.filter(p => p.stock_quantity > 0) || [];

  if (!lowStockProducts || lowStockProducts.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Package className="h-5 w-5 text-green-600" />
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
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <AlertTriangle className="h-5 w-5 text-orange-600" />
          Alertas de Estoque
        </CardTitle>
        <CardDescription>
          {outOfStock.length} esgotados, {lowStock.length} com estoque baixo
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-2">
        {outOfStock.slice(0, 3).map((product) => (
          <div
            key={product.id}
            className="flex items-center justify-between p-2 rounded-lg border border-destructive/20 bg-destructive/5"
          >
            <div className="flex-1">
              <p className="font-medium text-sm">{product.name}</p>
              <Badge variant="destructive" className="mt-1">
                Esgotado
              </Badge>
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={() => navigate(`/admin/products?edit=${product.id}`)}
            >
              Editar
            </Button>
          </div>
        ))}
        
        {lowStock.slice(0, 3).map((product) => (
          <div
            key={product.id}
            className="flex items-center justify-between p-2 rounded-lg border border-orange-200 dark:border-orange-900 bg-orange-50 dark:bg-orange-950/20"
          >
            <div className="flex-1">
              <p className="font-medium text-sm">{product.name}</p>
              <Badge variant="secondary" className="mt-1">
                {product.stock_quantity} restantes
              </Badge>
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={() => navigate(`/admin/products?edit=${product.id}`)}
            >
              Editar
            </Button>
          </div>
        ))}

        {lowStockProducts.length > 6 && (
          <Button
            variant="ghost"
            className="w-full mt-2"
            onClick={() => navigate('/admin/products?filter=low-stock')}
          >
            Ver todos ({lowStockProducts.length})
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
