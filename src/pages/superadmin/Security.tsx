import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Shield, Lock, AlertTriangle, FileText, Users, Activity, CheckCircle, XCircle, Eye, Trash2, Download, RefreshCw, Search } from "lucide-react";
import { format, formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";
import { toast } from "sonner";
import { Progress } from "@/components/ui/progress";
import { Label } from "@/components/ui/label";

const Security = () => {
  const queryClient = useQueryClient();
  const [auditSearch, setAuditSearch] = useState("");
  const [auditFilter, setAuditFilter] = useState("all");
  const [lgpdDialogOpen, setLgpdDialogOpen] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState<any>(null);
  const [responseNotes, setResponseNotes] = useState("");

  // Security score calculation
  const { data: securityScore } = useQuery({
    queryKey: ["security-score"],
    queryFn: async () => {
      let score = 100;
      const issues: string[] = [];

      // Check for stores without recent activity
      const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
      const { count: inactiveStores } = await supabase
        .from("stores")
        .select("id", { count: "exact" })
        .lt("updated_at", thirtyDaysAgo.toISOString());

      if ((inactiveStores || 0) > 10) {
        score -= 10;
        issues.push(`${inactiveStores} lojas inativas há mais de 30 dias`);
      }

      // Check pending compliance requests
      const { count: pendingRequests } = await supabase
        .from("compliance_requests")
        .select("id", { count: "exact" })
        .eq("status", "pending");

      if ((pendingRequests || 0) > 0) {
        score -= 15;
        issues.push(`${pendingRequests} solicitações LGPD pendentes`);
      }

      // Check unresolved alerts
      const { count: unresolvedAlerts } = await supabase
        .from("system_alerts")
        .select("id", { count: "exact" })
        .eq("is_resolved", false)
        .eq("severity", "critical");

      if ((unresolvedAlerts || 0) > 0) {
        score -= 20;
        issues.push(`${unresolvedAlerts} alertas críticos não resolvidos`);
      }

      return {
        score: Math.max(0, score),
        issues,
        lastCheck: new Date(),
      };
    },
  });

  // Audit logs
  const { data: auditLogs, isLoading: loadingAudit } = useQuery({
    queryKey: ["admin-audit-logs", auditFilter],
    queryFn: async () => {
      let query = supabase
        .from("admin_audit_logs")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(100);

      if (auditFilter !== "all") {
        query = query.eq("action_type", auditFilter);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
  });

  // Active sessions
  const { data: sessions, isLoading: loadingSessions } = useQuery({
    queryKey: ["admin-sessions"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("admin_sessions")
        .select("*")
        .eq("is_active", true)
        .order("last_activity_at", { ascending: false });

      if (error) throw error;
      return data;
    },
  });

  // LGPD/Compliance requests
  const { data: complianceRequests, isLoading: loadingCompliance } = useQuery({
    queryKey: ["compliance-requests"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("compliance_requests")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data;
    },
  });

  // System alerts
  const { data: systemAlerts } = useQuery({
    queryKey: ["system-alerts-all"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("system_alerts")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(50);

      if (error) throw error;
      return data;
    },
  });

  // Terminate session
  const terminateSession = useMutation({
    mutationFn: async (sessionId: string) => {
      const { error } = await supabase
        .from("admin_sessions")
        .update({ is_active: false })
        .eq("id", sessionId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-sessions"] });
      toast.success("Sessão encerrada!");
    },
  });

  // Process compliance request
  const processRequest = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const { data: { user } } = await supabase.auth.getUser();
      const { error } = await supabase
        .from("compliance_requests")
        .update({
          status,
          processed_by: user?.id,
          processed_at: new Date().toISOString(),
          completed_at: status === "completed" ? new Date().toISOString() : null,
          notes: responseNotes,
        })
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["compliance-requests"] });
      setLgpdDialogOpen(false);
      setSelectedRequest(null);
      setResponseNotes("");
      toast.success("Solicitação processada!");
    },
  });

  const getScoreColor = (score: number) => {
    if (score >= 80) return "text-green-500";
    if (score >= 50) return "text-yellow-500";
    return "text-red-500";
  };

  const getScoreLabel = (score: number) => {
    if (score >= 80) return "Excelente";
    if (score >= 50) return "Moderado";
    return "Crítico";
  };

  const getRequestTypeLabel = (type: string) => {
    const labels: Record<string, string> = {
      data_export: "Exportação de Dados",
      data_deletion: "Exclusão de Dados",
      consent_withdrawal: "Revogação de Consentimento",
    };
    return labels[type] || type;
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "pending":
        return <Badge variant="outline">Pendente</Badge>;
      case "in_progress":
        return <Badge className="bg-blue-500">Em andamento</Badge>;
      case "completed":
        return <Badge className="bg-green-500">Concluído</Badge>;
      case "rejected":
        return <Badge variant="destructive">Rejeitado</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  const filteredLogs = auditLogs?.filter(log => {
    if (!auditSearch) return true;
    const searchLower = auditSearch.toLowerCase();
    return (
      log.action_type.toLowerCase().includes(searchLower) ||
      log.target_type.toLowerCase().includes(searchLower) ||
      (log.details && JSON.stringify(log.details).toLowerCase().includes(searchLower))
    );
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Shield className="h-6 w-6" />
          Segurança e Compliance
        </h1>
        <p className="text-muted-foreground">Monitore a segurança e gerencie conformidade LGPD</p>
      </div>

      {/* Security Score */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Lock className="h-5 w-5" />
              Score de Segurança
            </CardTitle>
            <CardDescription>Avaliação geral da segurança da plataforma</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-8">
              <div className="text-center">
                <div className={`text-5xl font-bold ${getScoreColor(securityScore?.score || 0)}`}>
                  {securityScore?.score || 0}
                </div>
                <p className={`text-sm font-medium ${getScoreColor(securityScore?.score || 0)}`}>
                  {getScoreLabel(securityScore?.score || 0)}
                </p>
              </div>
              <div className="flex-1">
                <Progress value={securityScore?.score || 0} className="h-3 mb-4" />
                {securityScore?.issues && securityScore.issues.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-sm font-medium">Problemas detectados:</p>
                    {securityScore.issues.map((issue, index) => (
                      <div key={index} className="flex items-center gap-2 text-sm text-muted-foreground">
                        <AlertTriangle className="h-4 w-4 text-yellow-500" />
                        {issue}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="h-5 w-5" />
              Resumo
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Sessões ativas</span>
              <Badge variant="secondary">{sessions?.length || 0}</Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Logs hoje</span>
              <Badge variant="secondary">
                {auditLogs?.filter(l => new Date(l.created_at).toDateString() === new Date().toDateString()).length || 0}
              </Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">LGPD pendentes</span>
              <Badge variant={complianceRequests?.filter(r => r.status === "pending").length ? "destructive" : "secondary"}>
                {complianceRequests?.filter(r => r.status === "pending").length || 0}
              </Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Alertas ativos</span>
              <Badge variant={systemAlerts?.filter(a => !a.is_resolved).length ? "destructive" : "secondary"}>
                {systemAlerts?.filter(a => !a.is_resolved).length || 0}
              </Badge>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="audit">
        <TabsList>
          <TabsTrigger value="audit">Logs de Auditoria</TabsTrigger>
          <TabsTrigger value="sessions">Sessões Ativas</TabsTrigger>
          <TabsTrigger value="lgpd">LGPD</TabsTrigger>
          <TabsTrigger value="alerts">Alertas</TabsTrigger>
        </TabsList>

        <TabsContent value="audit">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Logs de Auditoria</CardTitle>
                  <CardDescription>Histórico de ações administrativas</CardDescription>
                </div>
                <div className="flex items-center gap-2">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input 
                      placeholder="Buscar..." 
                      className="pl-10 w-64"
                      value={auditSearch}
                      onChange={(e) => setAuditSearch(e.target.value)}
                    />
                  </div>
                  <Select value={auditFilter} onValueChange={setAuditFilter}>
                    <SelectTrigger className="w-40">
                      <SelectValue placeholder="Filtrar" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todos</SelectItem>
                      <SelectItem value="create">Criação</SelectItem>
                      <SelectItem value="update">Atualização</SelectItem>
                      <SelectItem value="delete">Exclusão</SelectItem>
                      <SelectItem value="login">Login</SelectItem>
                    </SelectContent>
                  </Select>
                  <Button variant="outline" size="icon">
                    <Download className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Data/Hora</TableHead>
                    <TableHead>Ação</TableHead>
                    <TableHead>Alvo</TableHead>
                    <TableHead>Detalhes</TableHead>
                    <TableHead>Admin</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loadingAudit ? (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center py-8">Carregando...</TableCell>
                    </TableRow>
                  ) : filteredLogs && filteredLogs.length > 0 ? (
                    filteredLogs.map((log) => (
                      <TableRow key={log.id}>
                        <TableCell className="text-sm">
                          {format(new Date(log.created_at), "dd/MM/yyyy HH:mm:ss")}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">{log.action_type}</Badge>
                        </TableCell>
                        <TableCell>{log.target_type}</TableCell>
                        <TableCell className="max-w-xs truncate text-sm text-muted-foreground">
                          {log.details ? JSON.stringify(log.details).substring(0, 50) + "..." : "-"}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {log.admin_user_id.substring(0, 8)}...
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                        Nenhum log encontrado
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="sessions">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5" />
                Sessões Ativas
              </CardTitle>
              <CardDescription>Gerencie sessões de administradores logados</CardDescription>
            </CardHeader>
            <CardContent>
              {loadingSessions ? (
                <div className="text-center py-8">Carregando...</div>
              ) : sessions && sessions.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Usuário</TableHead>
                      <TableHead>IP</TableHead>
                      <TableHead>Dispositivo</TableHead>
                      <TableHead>Última Atividade</TableHead>
                      <TableHead>Ações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {sessions.map((session) => (
                      <TableRow key={session.id}>
                        <TableCell>{session.user_email || session.user_id.substring(0, 8) + "..."}</TableCell>
                        <TableCell className="font-mono text-sm">{session.ip_address || "-"}</TableCell>
                        <TableCell className="max-w-xs truncate text-sm">
                          {session.user_agent?.substring(0, 40) || "-"}
                        </TableCell>
                        <TableCell>
                          {formatDistanceToNow(new Date(session.last_activity_at), { addSuffix: true, locale: ptBR })}
                        </TableCell>
                        <TableCell>
                          <Button 
                            variant="ghost" 
                            size="sm"
                            className="text-red-500 hover:text-red-600"
                            onClick={() => terminateSession.mutate(session.id)}
                            disabled={terminateSession.isPending}
                          >
                            <XCircle className="h-4 w-4 mr-1" />
                            Encerrar
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <Users className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>Nenhuma sessão ativa</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="lgpd">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                Solicitações LGPD
              </CardTitle>
              <CardDescription>Gerencie solicitações de privacidade e proteção de dados</CardDescription>
            </CardHeader>
            <CardContent>
              {loadingCompliance ? (
                <div className="text-center py-8">Carregando...</div>
              ) : complianceRequests && complianceRequests.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Data</TableHead>
                      <TableHead>Tipo</TableHead>
                      <TableHead>Usuário</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Ações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {complianceRequests.map((request) => (
                      <TableRow key={request.id}>
                        <TableCell>{format(new Date(request.created_at), "dd/MM/yyyy HH:mm")}</TableCell>
                        <TableCell>{getRequestTypeLabel(request.request_type)}</TableCell>
                        <TableCell>
                          <div>
                            <p className="font-medium">{request.user_name || "-"}</p>
                            <p className="text-xs text-muted-foreground">{request.user_email}</p>
                          </div>
                        </TableCell>
                        <TableCell>{getStatusBadge(request.status)}</TableCell>
                        <TableCell>
                          <Button 
                            variant="ghost" 
                            size="sm"
                            onClick={() => {
                              setSelectedRequest(request);
                              setLgpdDialogOpen(true);
                            }}
                          >
                            <Eye className="h-4 w-4 mr-1" />
                            Ver
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <CheckCircle className="h-12 w-12 mx-auto mb-4 opacity-50 text-green-500" />
                  <p>Nenhuma solicitação LGPD pendente</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* LGPD Dialog */}
          <Dialog open={lgpdDialogOpen} onOpenChange={setLgpdDialogOpen}>
            <DialogContent className="max-w-lg">
              <DialogHeader>
                <DialogTitle>Solicitação LGPD</DialogTitle>
                <DialogDescription>Processar solicitação de {getRequestTypeLabel(selectedRequest?.request_type || "")}</DialogDescription>
              </DialogHeader>
              {selectedRequest && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label className="text-muted-foreground">Usuário</Label>
                      <p className="font-medium">{selectedRequest.user_name || selectedRequest.user_email}</p>
                    </div>
                    <div>
                      <Label className="text-muted-foreground">Data da Solicitação</Label>
                      <p className="font-medium">{format(new Date(selectedRequest.created_at), "dd/MM/yyyy HH:mm")}</p>
                    </div>
                  </div>
                  <div>
                    <Label className="text-muted-foreground">Status Atual</Label>
                    <div className="mt-1">{getStatusBadge(selectedRequest.status)}</div>
                  </div>
                  {selectedRequest.status === "pending" && (
                    <div>
                      <Label>Observações</Label>
                      <Textarea 
                        placeholder="Adicione observações sobre o processamento..."
                        value={responseNotes}
                        onChange={(e) => setResponseNotes(e.target.value)}
                      />
                    </div>
                  )}
                </div>
              )}
              <DialogFooter>
                {selectedRequest?.status === "pending" && (
                  <>
                    <Button 
                      variant="outline" 
                      onClick={() => processRequest.mutate({ id: selectedRequest.id, status: "rejected" })}
                      disabled={processRequest.isPending}
                    >
                      Rejeitar
                    </Button>
                    <Button 
                      variant="outline"
                      onClick={() => processRequest.mutate({ id: selectedRequest.id, status: "in_progress" })}
                      disabled={processRequest.isPending}
                    >
                      Em Andamento
                    </Button>
                    <Button 
                      onClick={() => processRequest.mutate({ id: selectedRequest.id, status: "completed" })}
                      disabled={processRequest.isPending}
                    >
                      Concluir
                    </Button>
                  </>
                )}
                {selectedRequest?.status !== "pending" && (
                  <Button variant="outline" onClick={() => setLgpdDialogOpen(false)}>Fechar</Button>
                )}
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </TabsContent>

        <TabsContent value="alerts">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5" />
                Histórico de Alertas
              </CardTitle>
              <CardDescription>Todos os alertas do sistema</CardDescription>
            </CardHeader>
            <CardContent>
              {systemAlerts && systemAlerts.length > 0 ? (
                <div className="space-y-3">
                  {systemAlerts.map((alert) => (
                    <div 
                      key={alert.id}
                      className={`p-4 rounded-lg border ${
                        alert.is_resolved 
                          ? 'bg-muted/30 border-border' 
                          : alert.severity === 'critical'
                            ? 'border-red-500/50 bg-red-500/5'
                            : 'border-yellow-500/50 bg-yellow-500/5'
                      }`}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex items-start gap-3">
                          {alert.is_resolved ? (
                            <CheckCircle className="h-5 w-5 text-green-500 mt-0.5" />
                          ) : alert.severity === 'critical' ? (
                            <XCircle className="h-5 w-5 text-red-500 mt-0.5" />
                          ) : (
                            <AlertTriangle className="h-5 w-5 text-yellow-500 mt-0.5" />
                          )}
                          <div>
                            <p className="font-medium">{alert.title}</p>
                            <p className="text-sm text-muted-foreground">{alert.message}</p>
                            <div className="flex items-center gap-2 mt-2">
                              <Badge variant="outline">{alert.alert_type}</Badge>
                              <span className="text-xs text-muted-foreground">
                                {formatDistanceToNow(new Date(alert.created_at), { addSuffix: true, locale: ptBR })}
                              </span>
                            </div>
                          </div>
                        </div>
                        {alert.is_resolved && (
                          <Badge className="bg-green-500/10 text-green-600">Resolvido</Badge>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <CheckCircle className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>Nenhum alerta registrado</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default Security;
