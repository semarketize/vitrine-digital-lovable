import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Database, HardDrive, Wifi, Zap, CheckCircle2, AlertTriangle, XCircle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useState } from "react";

interface HealthStatus {
  name: string;
  status: 'healthy' | 'degraded' | 'down';
  responseTime?: number;
  icon: React.ReactNode;
  lastCheck: Date;
}

export const HealthCheckWidget = () => {
  const [isRefreshing, setIsRefreshing] = useState(false);

  const { data: healthStatus, isLoading, refetch } = useQuery({
    queryKey: ["system-health-check"],
    queryFn: async (): Promise<HealthStatus[]> => {
      const startTime = Date.now();
      const results: HealthStatus[] = [];

      // Check Database
      try {
        const dbStart = Date.now();
        await supabase.from("stores").select("id").limit(1);
        const dbTime = Date.now() - dbStart;
        results.push({
          name: "Banco de Dados",
          status: dbTime < 500 ? 'healthy' : dbTime < 2000 ? 'degraded' : 'down',
          responseTime: dbTime,
          icon: <Database className="h-4 w-4" />,
          lastCheck: new Date(),
        });
      } catch {
        results.push({
          name: "Banco de Dados",
          status: 'down',
          icon: <Database className="h-4 w-4" />,
          lastCheck: new Date(),
        });
      }

      // Check Storage
      try {
        const storageStart = Date.now();
        await supabase.storage.from("store-logos").list("", { limit: 1 });
        const storageTime = Date.now() - storageStart;
        results.push({
          name: "Storage",
          status: storageTime < 1000 ? 'healthy' : storageTime < 3000 ? 'degraded' : 'down',
          responseTime: storageTime,
          icon: <HardDrive className="h-4 w-4" />,
          lastCheck: new Date(),
        });
      } catch {
        results.push({
          name: "Storage",
          status: 'down',
          icon: <HardDrive className="h-4 w-4" />,
          lastCheck: new Date(),
        });
      }

      // Check Auth
      try {
        const authStart = Date.now();
        await supabase.auth.getSession();
        const authTime = Date.now() - authStart;
        results.push({
          name: "Autenticação",
          status: authTime < 500 ? 'healthy' : authTime < 2000 ? 'degraded' : 'down',
          responseTime: authTime,
          icon: <Wifi className="h-4 w-4" />,
          lastCheck: new Date(),
        });
      } catch {
        results.push({
          name: "Autenticação",
          status: 'down',
          icon: <Wifi className="h-4 w-4" />,
          lastCheck: new Date(),
        });
      }

      // Check API (via realtime)
      try {
        const apiStart = Date.now();
        const channel = supabase.channel('health-check');
        await new Promise((resolve) => {
          channel.subscribe((status) => {
            if (status === 'SUBSCRIBED') {
              resolve(true);
            }
          });
          setTimeout(resolve, 2000);
        });
        await supabase.removeChannel(channel);
        const apiTime = Date.now() - apiStart;
        results.push({
          name: "Realtime API",
          status: apiTime < 1000 ? 'healthy' : apiTime < 3000 ? 'degraded' : 'down',
          responseTime: apiTime,
          icon: <Zap className="h-4 w-4" />,
          lastCheck: new Date(),
        });
      } catch {
        results.push({
          name: "Realtime API",
          status: 'degraded',
          icon: <Zap className="h-4 w-4" />,
          lastCheck: new Date(),
        });
      }

      return results;
    },
    refetchInterval: 60000, // Check every minute
  });

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await refetch();
    setIsRefreshing(false);
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'healthy':
        return <CheckCircle2 className="h-4 w-4 text-green-500" />;
      case 'degraded':
        return <AlertTriangle className="h-4 w-4 text-yellow-500" />;
      case 'down':
        return <XCircle className="h-4 w-4 text-red-500" />;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'healthy':
        return <Badge className="bg-green-500/10 text-green-500 hover:bg-green-500/20">Saudável</Badge>;
      case 'degraded':
        return <Badge className="bg-yellow-500/10 text-yellow-500 hover:bg-yellow-500/20">Degradado</Badge>;
      case 'down':
        return <Badge className="bg-red-500/10 text-red-500 hover:bg-red-500/20">Offline</Badge>;
    }
  };

  const overallStatus = healthStatus?.every(h => h.status === 'healthy') 
    ? 'healthy' 
    : healthStatus?.some(h => h.status === 'down') 
      ? 'down' 
      : 'degraded';

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle className="flex items-center gap-2">
            {getStatusIcon(overallStatus)}
            Status do Sistema
          </CardTitle>
          <CardDescription>Monitoramento em tempo real dos serviços</CardDescription>
        </div>
        <Button variant="outline" size="sm" onClick={handleRefresh} disabled={isRefreshing}>
          <RefreshCw className={`h-4 w-4 mr-2 ${isRefreshing ? 'animate-spin' : ''}`} />
          Atualizar
        </Button>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {isLoading ? (
            <div className="text-center py-4 text-muted-foreground">Verificando serviços...</div>
          ) : (
            healthStatus?.map((service, index) => (
              <div key={index} className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                <div className="flex items-center gap-3">
                  <div className="h-8 w-8 rounded-full bg-background flex items-center justify-center">
                    {service.icon}
                  </div>
                  <div>
                    <p className="font-medium text-sm">{service.name}</p>
                    {service.responseTime && (
                      <p className="text-xs text-muted-foreground">{service.responseTime}ms</p>
                    )}
                  </div>
                </div>
                {getStatusBadge(service.status)}
              </div>
            ))
          )}
        </div>
      </CardContent>
    </Card>
  );
};
