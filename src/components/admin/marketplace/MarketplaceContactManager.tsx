import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { 
  MessageSquare, Clock, CheckCircle, Archive,
  Phone, Mail, User, Calendar, MoreVertical
} from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";

interface MarketplaceContactManagerProps {
  storeId?: string;
  profileId?: string;
}

interface ContactRequest {
  id: string;
  customer_name: string;
  customer_phone: string | null;
  customer_email: string | null;
  message: string;
  status: "pending" | "contacted" | "completed" | "archived";
  notes: string | null;
  created_at: string;
}

const statusConfig = {
  pending: { label: "Pendente", color: "bg-amber-100 text-amber-700 border-amber-200", icon: Clock },
  contacted: { label: "Contatado", color: "bg-blue-100 text-blue-700 border-blue-200", icon: Phone },
  completed: { label: "Concluído", color: "bg-emerald-100 text-emerald-700 border-emerald-200", icon: CheckCircle },
  archived: { label: "Arquivado", color: "bg-gray-100 text-gray-700 border-gray-200", icon: Archive },
};

export function MarketplaceContactManager({ storeId, profileId }: MarketplaceContactManagerProps) {
  const queryClient = useQueryClient();
  const [selectedRequest, setSelectedRequest] = useState<ContactRequest | null>(null);
  const [activeTab, setActiveTab] = useState("pending");

  // Fetch contact requests
  const { data: requests, isLoading } = useQuery({
    queryKey: ["marketplace-contact-requests", storeId, profileId],
    queryFn: async () => {
      let query = supabase
        .from("marketplace_contact_requests")
        .select("*")
        .order("created_at", { ascending: false });

      if (storeId) {
        query = query.eq("store_id", storeId);
      } else if (profileId) {
        query = query.eq("profile_id", profileId);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data as ContactRequest[];
    },
    enabled: !!(storeId || profileId),
  });

  // Update status mutation
  const updateStatusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const { error } = await supabase
        .from("marketplace_contact_requests")
        .update({ status, updated_at: new Date().toISOString() })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Status atualizado!");
      queryClient.invalidateQueries({ queryKey: ["marketplace-contact-requests", storeId, profileId] });
    },
  });

  const filteredRequests = requests?.filter((r) => {
    if (activeTab === "all") return true;
    return r.status === activeTab;
  }) || [];

  const pendingCount = requests?.filter((r) => r.status === "pending").length || 0;

  const handleStatusChange = (id: string, status: string) => {
    updateStatusMutation.mutate({ id, status });
  };

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-lg flex items-center gap-2">
                <MessageSquare className="w-5 h-5 text-primary" />
                Solicitações de Contato
                {pendingCount > 0 && (
                  <Badge variant="destructive" className="ml-2">
                    {pendingCount} {pendingCount === 1 ? "nova" : "novas"}
                  </Badge>
                )}
              </CardTitle>
              <CardDescription>
                Gerencie as solicitações de orçamento e contato dos clientes
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="grid w-full grid-cols-4 mb-4">
              <TabsTrigger value="pending" className="gap-1">
                <Clock className="w-3 h-3" />
                <span className="hidden sm:inline">Pendentes</span>
                {pendingCount > 0 && (
                  <Badge variant="secondary" className="ml-1 h-5 px-1.5">
                    {pendingCount}
                  </Badge>
                )}
              </TabsTrigger>
              <TabsTrigger value="contacted" className="gap-1">
                <Phone className="w-3 h-3" />
                <span className="hidden sm:inline">Contatados</span>
              </TabsTrigger>
              <TabsTrigger value="completed" className="gap-1">
                <CheckCircle className="w-3 h-3" />
                <span className="hidden sm:inline">Concluídos</span>
              </TabsTrigger>
              <TabsTrigger value="all" className="gap-1">
                <Archive className="w-3 h-3" />
                <span className="hidden sm:inline">Todos</span>
              </TabsTrigger>
            </TabsList>

            <div className="space-y-3">
              {isLoading ? (
                <div className="space-y-3">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="h-24 bg-muted rounded-lg animate-pulse" />
                  ))}
                </div>
              ) : filteredRequests.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  <MessageSquare className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p className="font-medium">Nenhuma solicitação {activeTab !== "all" ? statusConfig[activeTab as keyof typeof statusConfig]?.label.toLowerCase() : ""}</p>
                  <p className="text-sm mt-1">
                    As solicitações de contato aparecerão aqui
                  </p>
                </div>
              ) : (
                filteredRequests.map((request) => {
                  const config = statusConfig[request.status];
                  const StatusIcon = config.icon;

                  return (
                    <div
                      key={request.id}
                      className="p-4 border rounded-lg hover:bg-muted/50 transition-colors cursor-pointer"
                      onClick={() => setSelectedRequest(request)}
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <User className="w-4 h-4 text-muted-foreground" />
                            <span className="font-medium">{request.customer_name}</span>
                            <Badge className={config.color}>
                              <StatusIcon className="w-3 h-3 mr-1" />
                              {config.label}
                            </Badge>
                          </div>
                          <p className="text-sm text-muted-foreground line-clamp-2 mb-2">
                            {request.message}
                          </p>
                          <div className="flex items-center gap-4 text-xs text-muted-foreground">
                            {request.customer_phone && (
                              <span className="flex items-center gap-1">
                                <Phone className="w-3 h-3" />
                                {request.customer_phone}
                              </span>
                            )}
                            {request.customer_email && (
                              <span className="flex items-center gap-1">
                                <Mail className="w-3 h-3" />
                                {request.customer_email}
                              </span>
                            )}
                            <span className="flex items-center gap-1">
                              <Calendar className="w-3 h-3" />
                              {format(new Date(request.created_at), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}
                            </span>
                          </div>
                        </div>

                        <DropdownMenu>
                          <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                            <Button variant="ghost" size="icon" className="h-8 w-8">
                              <MoreVertical className="w-4 h-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={(e) => { e.stopPropagation(); handleStatusChange(request.id, "pending"); }}>
                              <Clock className="w-4 h-4 mr-2" />
                              Marcar como Pendente
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={(e) => { e.stopPropagation(); handleStatusChange(request.id, "contacted"); }}>
                              <Phone className="w-4 h-4 mr-2" />
                              Marcar como Contatado
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={(e) => { e.stopPropagation(); handleStatusChange(request.id, "completed"); }}>
                              <CheckCircle className="w-4 h-4 mr-2" />
                              Marcar como Concluído
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={(e) => { e.stopPropagation(); handleStatusChange(request.id, "archived"); }}>
                              <Archive className="w-4 h-4 mr-2" />
                              Arquivar
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </Tabs>
        </CardContent>
      </Card>

      {/* Detail Dialog */}
      <Dialog open={!!selectedRequest} onOpenChange={() => setSelectedRequest(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Detalhes da Solicitação</DialogTitle>
            <DialogDescription>
              Informações completas do contato
            </DialogDescription>
          </DialogHeader>
          {selectedRequest && (
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <Badge className={statusConfig[selectedRequest.status].color}>
                  {statusConfig[selectedRequest.status].label}
                </Badge>
                <span className="text-sm text-muted-foreground">
                  {format(new Date(selectedRequest.created_at), "dd 'de' MMMM 'de' yyyy 'às' HH:mm", { locale: ptBR })}
                </span>
              </div>

              <div className="space-y-3">
                <div>
                  <Label className="text-xs text-muted-foreground">Nome</Label>
                  <p className="font-medium">{selectedRequest.customer_name}</p>
                </div>
                
                {selectedRequest.customer_phone && (
                  <div>
                    <Label className="text-xs text-muted-foreground">Telefone</Label>
                    <p className="font-medium">
                      <a 
                        href={`tel:${selectedRequest.customer_phone}`}
                        className="text-primary hover:underline"
                      >
                        {selectedRequest.customer_phone}
                      </a>
                    </p>
                  </div>
                )}

                {selectedRequest.customer_email && (
                  <div>
                    <Label className="text-xs text-muted-foreground">E-mail</Label>
                    <p className="font-medium">
                      <a 
                        href={`mailto:${selectedRequest.customer_email}`}
                        className="text-primary hover:underline"
                      >
                        {selectedRequest.customer_email}
                      </a>
                    </p>
                  </div>
                )}

                <div>
                  <Label className="text-xs text-muted-foreground">Mensagem</Label>
                  <p className="whitespace-pre-wrap bg-muted p-3 rounded-lg text-sm">
                    {selectedRequest.message}
                  </p>
                </div>
              </div>

              <div className="flex gap-2 pt-4 border-t">
                {selectedRequest.customer_phone && (
                  <Button asChild className="flex-1">
                    <a href={`https://wa.me/55${selectedRequest.customer_phone.replace(/\D/g, "")}`} target="_blank" rel="noopener noreferrer">
                      <Phone className="w-4 h-4 mr-2" />
                      WhatsApp
                    </a>
                  </Button>
                )}
                {selectedRequest.customer_email && (
                  <Button variant="outline" asChild className="flex-1">
                    <a href={`mailto:${selectedRequest.customer_email}`}>
                      <Mail className="w-4 h-4 mr-2" />
                      E-mail
                    </a>
                  </Button>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

function Label({ children, className }: { children: React.ReactNode; className?: string }) {
  return <p className={`text-xs font-medium ${className || ""}`}>{children}</p>;
}
