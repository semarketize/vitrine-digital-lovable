import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAvailabilityAlerts } from "@/hooks/useAvailabilityAlerts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Bell, 
  BellOff, 
  Package, 
  TrendingDown, 
  Trash2, 
  ExternalLink,
  CheckCircle,
  Clock
} from "lucide-react";

import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";

export function AlertsTab() {
  const { 
    activeAlerts, 
    notifiedAlerts, 
    isLoading: alertsLoading,
    removeAlert 
  } = useAvailabilityAlerts();
  
  // Fetch product details for alerts
  const productIds = [...new Set([...activeAlerts, ...notifiedAlerts].map(a => a.product_id))];
  
  const { data: products = [], isLoading: productsLoading } = useQuery({
    queryKey: ["alert-products", productIds],
    queryFn: async () => {
      if (productIds.length === 0) return [];
      
      const { data, error } = await supabase
        .from("products")
        .select(`
          id,
          name,
          current_price,
          original_price,
          stock_quantity,
          store_id,
          stores:store_id (
            name,
            slug
          ),
          product_images (
            image_url,
            order_position
          )
        `)
        .in("id", productIds);
      
      if (error) throw error;
      return data;
    },
    enabled: productIds.length > 0,
  });
  
  const isLoading = alertsLoading || productsLoading;
  
  const getProductInfo = (productId: string) => {
    return products.find((p: any) => p.id === productId);
  };
  
  if (isLoading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map(i => (
          <Skeleton key={i} className="h-24 rounded-lg" />
        ))}
      </div>
    );
  }
  
  const isEmpty = activeAlerts.length === 0 && notifiedAlerts.length === 0;
  
  if (isEmpty) {
    return (
      <div className="text-center py-12">
        <div className="w-16 h-16 mx-auto mb-4 bg-muted rounded-full flex items-center justify-center">
          <Bell className="h-8 w-8 text-muted-foreground" />
        </div>
        <h3 className="text-lg font-medium mb-2">Nenhum alerta configurado</h3>
        <p className="text-muted-foreground mb-4">
          Configure alertas de disponibilidade e preço nos produtos que você deseja acompanhar
        </p>
        <Button asChild>
          <a href="/">Explorar Produtos</a>
        </Button>
      </div>
    );
  }
  
  return (
    <div className="space-y-6">
      <Tabs defaultValue="active" className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="active" className="gap-2">
            <Bell className="h-4 w-4" />
            Ativos ({activeAlerts.length})
          </TabsTrigger>
          <TabsTrigger value="history" className="gap-2">
            <CheckCircle className="h-4 w-4" />
            Histórico ({notifiedAlerts.length})
          </TabsTrigger>
        </TabsList>
        
        <TabsContent value="active" className="mt-4 space-y-4">
          {activeAlerts.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">
              Nenhum alerta ativo no momento
            </p>
          ) : (
            activeAlerts.map((alert) => {
              const product = getProductInfo(alert.product_id);
              if (!product) return null;
              
              const mainImage = product.product_images
                ?.sort((a: any, b: any) => (a.order_position || 0) - (b.order_position || 0))[0]?.image_url;
              const store = product.stores as any;
              
              return (
                <Card key={alert.id}>
                  <CardContent className="p-4">
                    <div className="flex gap-4">
                      <div className="w-16 h-16 flex-shrink-0 bg-muted rounded-lg overflow-hidden">
                        {mainImage ? (
                          <img
                            src={mainImage}
                            alt={product.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <Package className="h-6 w-6 text-muted-foreground" />
                          </div>
                        )}
                      </div>
                      
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h4 className="font-medium truncate">{product.name}</h4>
                            {store && (
                              <p className="text-sm text-muted-foreground">{store.name}</p>
                            )}
                          </div>
                          <Badge variant={alert.alert_type === 'back_in_stock' ? 'secondary' : 'default'}>
                            {alert.alert_type === 'back_in_stock' ? (
                              <>
                                <Package className="h-3 w-3 mr-1" />
                                Estoque
                              </>
                            ) : (
                              <>
                                <TrendingDown className="h-3 w-3 mr-1" />
                                Preço
                              </>
                            )}
                          </Badge>
                        </div>
                        
                        <div className="mt-2 flex items-center gap-4 text-sm">
                          <span className="font-semibold text-primary">
                            R$ {product.current_price.toFixed(2)}
                          </span>
                          {alert.alert_type === 'price_drop' && alert.target_price && (
                            <span className="text-muted-foreground">
                              Meta: R$ {alert.target_price.toFixed(2)}
                            </span>
                          )}
                          {alert.alert_type === 'back_in_stock' && (
                            <Badge variant={product.stock_quantity > 0 ? "default" : "destructive"}>
                              {product.stock_quantity > 0 ? "Em estoque" : "Esgotado"}
                            </Badge>
                          )}
                        </div>
                        
                        <div className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
                          <Clock className="h-3 w-3" />
                          Criado {formatDistanceToNow(new Date(alert.created_at), { 
                            addSuffix: true, 
                            locale: ptBR 
                          })}
                        </div>
                      </div>
                      
                      <div className="flex flex-col gap-2">
                        {store && (
                          <Button variant="ghost" size="icon" asChild className="h-8 w-8">
                            <a href={`/store/${store.slug}/product/${product.id}`} target="_blank" rel="noopener noreferrer">
                              <ExternalLink className="h-4 w-4" />
                            </a>
                          </Button>
                        )}
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          className="h-8 w-8 text-destructive hover:text-destructive"
                          onClick={() => removeAlert(alert.product_id, alert.alert_type)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })
          )}
        </TabsContent>
        
        <TabsContent value="history" className="mt-4 space-y-4">
          {notifiedAlerts.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">
              Nenhum alerta notificado ainda
            </p>
          ) : (
            notifiedAlerts.map((alert) => {
              const product = getProductInfo(alert.product_id);
              if (!product) return null;
              
              const mainImage = product.product_images
                ?.sort((a: any, b: any) => (a.order_position || 0) - (b.order_position || 0))[0]?.image_url;
              const store = product.stores as any;
              
              return (
                <Card key={alert.id} className="opacity-75">
                  <CardContent className="p-4">
                    <div className="flex gap-4">
                      <div className="w-16 h-16 flex-shrink-0 bg-muted rounded-lg overflow-hidden">
                        {mainImage ? (
                          <img
                            src={mainImage}
                            alt={product.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <Package className="h-6 w-6 text-muted-foreground" />
                          </div>
                        )}
                      </div>
                      
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h4 className="font-medium truncate">{product.name}</h4>
                            {store && (
                              <p className="text-sm text-muted-foreground">{store.name}</p>
                            )}
                          </div>
                          <Badge variant="outline" className="text-green-600">
                            <CheckCircle className="h-3 w-3 mr-1" />
                            Notificado
                          </Badge>
                        </div>
                        
                        <div className="mt-2 flex items-center gap-4 text-sm">
                          <span className="font-semibold text-primary">
                            R$ {product.current_price.toFixed(2)}
                          </span>
                        </div>
                        
                        {alert.notified_at && (
                          <div className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
                            <CheckCircle className="h-3 w-3" />
                            Notificado {formatDistanceToNow(new Date(alert.notified_at), { 
                              addSuffix: true, 
                              locale: ptBR 
                            })}
                          </div>
                        )}
                      </div>
                      
                      {store && (
                        <Button variant="ghost" size="icon" asChild className="h-8 w-8">
                          <a href={`/store/${store.slug}/product/${product.id}`} target="_blank" rel="noopener noreferrer">
                            <ExternalLink className="h-4 w-4" />
                          </a>
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              );
            })
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
