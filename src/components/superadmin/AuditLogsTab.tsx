import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { 
  Search, 
  FileText, 
  Filter,
  RefreshCw,
  Loader2,
  Shield,
  Store,
  Users,
  Bell,
  Image,
  Lock,
  Unlock,
  UserX,
  UserCheck
} from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

const ACTION_TYPES = {
  promote_to_admin: { label: "Promover a Admin", icon: Shield, color: "bg-purple-500" },
  suspend_user: { label: "Suspender Usuário", icon: UserX, color: "bg-red-500" },
  reactivate_user: { label: "Reativar Usuário", icon: UserCheck, color: "bg-green-500" },
  block_store: { label: "Bloquear Loja", icon: Lock, color: "bg-red-500" },
  unblock_store: { label: "Desbloquear Loja", icon: Unlock, color: "bg-green-500" },
  toggle_marketplace_visibility: { label: "Visibilidade Marketplace", icon: Store, color: "bg-blue-500" },
  create_banner: { label: "Criar Banner", icon: Image, color: "bg-blue-500" },
  update_banner: { label: "Atualizar Banner", icon: Image, color: "bg-yellow-500" },
  delete_banner: { label: "Excluir Banner", icon: Image, color: "bg-red-500" },
  create_popup: { label: "Criar Pop-up", icon: Bell, color: "bg-blue-500" },
  update_popup: { label: "Atualizar Pop-up", icon: Bell, color: "bg-yellow-500" },
  delete_popup: { label: "Excluir Pop-up", icon: Bell, color: "bg-red-500" },
  create_notification: { label: "Criar Notificação", icon: Bell, color: "bg-blue-500" },
  update_notification: { label: "Atualizar Notificação", icon: Bell, color: "bg-yellow-500" },
  delete_notification: { label: "Excluir Notificação", icon: Bell, color: "bg-red-500" },
};

const TARGET_TYPES = {
  user: { label: "Usuário", icon: Users },
  customer: { label: "Cliente", icon: Users },
  store: { label: "Loja", icon: Store },
  banner: { label: "Banner", icon: Image },
  popup: { label: "Pop-up", icon: Bell },
  notification: { label: "Notificação", icon: Bell },
};

const AuditLogsTab = () => {
  const [search, setSearch] = useState("");
  const [actionFilter, setActionFilter] = useState<string>("all");
  const [targetFilter, setTargetFilter] = useState<string>("all");

  const { data: logs, isLoading, refetch, isRefetching } = useQuery({
    queryKey: ["admin-audit-logs"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("admin_audit_logs")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(100);
      
      if (error) throw error;
      return data;
    },
  });

  const filteredLogs = logs?.filter(log => {
    const matchesSearch = !search || 
      log.action_type.toLowerCase().includes(search.toLowerCase()) ||
      log.target_type.toLowerCase().includes(search.toLowerCase()) ||
      JSON.stringify(log.details).toLowerCase().includes(search.toLowerCase());
    
    const matchesAction = actionFilter === "all" || log.action_type === actionFilter;
    const matchesTarget = targetFilter === "all" || log.target_type === targetFilter;

    return matchesSearch && matchesAction && matchesTarget;
  });

  const getActionInfo = (actionType: string) => {
    return ACTION_TYPES[actionType as keyof typeof ACTION_TYPES] || { 
      label: actionType, 
      icon: FileText, 
      color: "bg-gray-500" 
    };
  };

  const getTargetInfo = (targetType: string) => {
    return TARGET_TYPES[targetType as keyof typeof TARGET_TYPES] || { 
      label: targetType, 
      icon: FileText 
    };
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col sm:flex-row justify-between gap-4">
          <div>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              Logs de Auditoria
            </CardTitle>
            <CardDescription>
              Histórico de ações administrativas na plataforma
            </CardDescription>
          </div>
          <div className="flex gap-2">
            <Badge variant="secondary" className="h-8 px-3">
              {logs?.length || 0} registros
            </Badge>
          </div>
        </div>
        
        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-2 mt-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input 
              placeholder="Buscar nos logs..." 
              value={search} 
              onChange={(e) => setSearch(e.target.value)} 
              className="pl-10" 
            />
          </div>
          <Select value={actionFilter} onValueChange={setActionFilter}>
            <SelectTrigger className="w-full sm:w-48">
              <Filter className="h-4 w-4 mr-2" />
              <SelectValue placeholder="Tipo de Ação" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas as ações</SelectItem>
              {Object.entries(ACTION_TYPES).map(([key, value]) => (
                <SelectItem key={key} value={key}>{value.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={targetFilter} onValueChange={setTargetFilter}>
            <SelectTrigger className="w-full sm:w-40">
              <SelectValue placeholder="Alvo" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos</SelectItem>
              {Object.entries(TARGET_TYPES).map(([key, value]) => (
                <SelectItem key={key} value={key}>{value.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button variant="outline" size="icon" onClick={() => refetch()} disabled={isRefetching}>
            <RefreshCw className={`h-4 w-4 ${isRefetching ? "animate-spin" : ""}`} />
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="flex justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin" />
          </div>
        ) : filteredLogs?.length === 0 ? (
          <p className="text-center text-muted-foreground py-8">
            Nenhum log encontrado
          </p>
        ) : (
          <div className="rounded-md border overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Data/Hora</TableHead>
                  <TableHead>Ação</TableHead>
                  <TableHead>Alvo</TableHead>
                  <TableHead>Detalhes</TableHead>
                  <TableHead>Admin ID</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredLogs?.map((log) => {
                  const actionInfo = getActionInfo(log.action_type);
                  const targetInfo = getTargetInfo(log.target_type);
                  const ActionIcon = actionInfo.icon;
                  const TargetIcon = targetInfo.icon;
                  
                  return (
                    <TableRow key={log.id}>
                      <TableCell className="text-sm">
                        {format(new Date(log.created_at), "dd/MM/yyyy HH:mm", { locale: ptBR })}
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary" className="gap-1">
                          <ActionIcon className="h-3 w-3" />
                          {actionInfo.label}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Badge variant="outline" className="gap-1">
                            <TargetIcon className="h-3 w-3" />
                            {targetInfo.label}
                          </Badge>
                          {log.target_id && (
                            <span className="text-xs font-mono text-muted-foreground">
                              {log.target_id.slice(0, 8)}...
                            </span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="max-w-xs">
                        {log.details && Object.keys(log.details as object).length > 0 ? (
                          <div className="text-xs text-muted-foreground">
                            {Object.entries(log.details as Record<string, any>).map(([key, value]) => (
                              <div key={key} className="truncate">
                                <span className="font-medium">{key}:</span> {String(value).slice(0, 50)}
                                {String(value).length > 50 ? "..." : ""}
                              </div>
                            ))}
                          </div>
                        ) : (
                          <span className="text-xs text-muted-foreground">-</span>
                        )}
                      </TableCell>
                      <TableCell className="font-mono text-xs text-muted-foreground">
                        {log.admin_user_id?.slice(0, 8)}...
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

export default AuditLogsTab;