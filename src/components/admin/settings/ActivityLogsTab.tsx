import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Search, RefreshCw, Package, Tag, ShoppingCart, Ticket, Image, Settings, Sparkles, MapPin, DollarSign, Plus, Pencil, Trash2, ToggleLeft, ArrowRightLeft } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

const ACTION_TYPES = {
  create: { label: "Criação", icon: Plus, color: "bg-green-500" },
  update: { label: "Edição", icon: Pencil, color: "bg-blue-500" },
  delete: { label: "Exclusão", icon: Trash2, color: "bg-red-500" },
  status_change: { label: "Status", icon: ArrowRightLeft, color: "bg-yellow-500" },
  toggle: { label: "Ativar/Desativar", icon: ToggleLeft, color: "bg-purple-500" },
  import: { label: "Importação", icon: Plus, color: "bg-teal-500" },
  export: { label: "Exportação", icon: Plus, color: "bg-orange-500" },
};

const TARGET_TYPES = {
  product: { label: "Produto", icon: Package },
  category: { label: "Categoria", icon: Tag },
  order: { label: "Pedido", icon: ShoppingCart },
  coupon: { label: "Cupom", icon: Ticket },
  banner: { label: "Banner", icon: Image },
  settings: { label: "Configurações", icon: Settings },
  highlight: { label: "Destaque", icon: Sparkles },
  zone: { label: "Zona de Entrega", icon: MapPin },
  fee: { label: "Taxa", icon: DollarSign },
};

interface ActivityLogsTabProps {
  storeId: string;
}

export const ActivityLogsTab = ({ storeId }: ActivityLogsTabProps) => {
  const [search, setSearch] = useState("");
  const [actionFilter, setActionFilter] = useState<string>("all");
  const [targetFilter, setTargetFilter] = useState<string>("all");

  const { data: logs, isLoading, refetch } = useQuery({
    queryKey: ["store-activity-logs", storeId],
    enabled: !!storeId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("store_activity_logs")
        .select("*")
        .eq("store_id", storeId)
        .order("created_at", { ascending: false })
        .limit(200);

      if (error) throw error;
      return data || [];
    },
  });

  const filteredLogs = logs?.filter((log) => {
    const matchesSearch = 
      search === "" ||
      log.target_name?.toLowerCase().includes(search.toLowerCase()) ||
      log.action_type.toLowerCase().includes(search.toLowerCase()) ||
      log.target_type.toLowerCase().includes(search.toLowerCase());

    const matchesAction = actionFilter === "all" || log.action_type === actionFilter;
    const matchesTarget = targetFilter === "all" || log.target_type === targetFilter;

    return matchesSearch && matchesAction && matchesTarget;
  }) || [];

  const getActionInfo = (actionType: string) => {
    return ACTION_TYPES[actionType as keyof typeof ACTION_TYPES] || { 
      label: actionType, 
      icon: Pencil, 
      color: "bg-gray-500" 
    };
  };

  const getTargetInfo = (targetType: string) => {
    return TARGET_TYPES[targetType as keyof typeof TARGET_TYPES] || { 
      label: targetType, 
      icon: Package 
    };
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-4 w-64 mt-2" />
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {[1, 2, 3, 4, 5].map((i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              Logs de Atividade
              <Badge variant="secondary">{filteredLogs.length}</Badge>
            </CardTitle>
            <CardDescription>
              Histórico de alterações realizadas na sua loja
            </CardDescription>
          </div>
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            <RefreshCw className="w-4 h-4 mr-2" />
            Atualizar
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Buscar por nome..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10"
            />
          </div>
          <Select value={actionFilter} onValueChange={setActionFilter}>
            <SelectTrigger className="w-full sm:w-40">
              <SelectValue placeholder="Ação" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas ações</SelectItem>
              {Object.entries(ACTION_TYPES).map(([key, { label }]) => (
                <SelectItem key={key} value={key}>{label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={targetFilter} onValueChange={setTargetFilter}>
            <SelectTrigger className="w-full sm:w-40">
              <SelectValue placeholder="Tipo" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos tipos</SelectItem>
              {Object.entries(TARGET_TYPES).map(([key, { label }]) => (
                <SelectItem key={key} value={key}>{label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Table */}
        {filteredLogs.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            <Settings className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p>Nenhuma atividade registrada ainda</p>
            <p className="text-sm mt-1">As alterações na loja aparecerão aqui</p>
          </div>
        ) : (
          <div className="border rounded-lg overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Data/Hora</TableHead>
                  <TableHead>Ação</TableHead>
                  <TableHead>Tipo</TableHead>
                  <TableHead>Item</TableHead>
                  <TableHead className="hidden md:table-cell">Detalhes</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredLogs.map((log) => {
                  const actionInfo = getActionInfo(log.action_type);
                  const targetInfo = getTargetInfo(log.target_type);
                  const ActionIcon = actionInfo.icon;
                  const TargetIcon = targetInfo.icon;

                  return (
                    <TableRow key={log.id}>
                      <TableCell className="text-sm text-muted-foreground whitespace-nowrap">
                        {format(new Date(log.created_at), "dd/MM/yy HH:mm", { locale: ptBR })}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="gap-1">
                          <span className={`w-2 h-2 rounded-full ${actionInfo.color}`} />
                          {actionInfo.label}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <TargetIcon className="w-4 h-4 text-muted-foreground" />
                          <span className="text-sm">{targetInfo.label}</span>
                        </div>
                      </TableCell>
                      <TableCell className="font-medium max-w-[200px] truncate">
                        {log.target_name || "-"}
                      </TableCell>
                      <TableCell className="hidden md:table-cell text-sm text-muted-foreground max-w-[200px] truncate">
                        {log.details && Object.keys(log.details).length > 0 
                          ? JSON.stringify(log.details).slice(0, 50) + "..." 
                          : "-"}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
