import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Button } from "@/components/ui/button";
import { ChevronDown, ChevronRight, History, ShoppingBag, ArrowDownCircle, ArrowUpCircle } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { useState } from "react";

interface CashRegisterHistoryProps {
  storeId: string;
}

export const CashRegisterHistory = ({ storeId }: CashRegisterHistoryProps) => {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const { data: registers, isLoading } = useQuery({
    queryKey: ["cash-register-history", storeId],
    queryFn: async () => {
      const { data } = await supabase
        .from("cash_registers")
        .select("*")
        .eq("store_id", storeId)
        .eq("status", "closed")
        .order("closed_at", { ascending: false })
        .limit(50);
      return data || [];
    },
  });

  const { data: expandedMovements } = useQuery({
    queryKey: ["cash-movements-history", expandedId],
    enabled: !!expandedId,
    queryFn: async () => {
      const { data } = await supabase
        .from("cash_movements")
        .select("*")
        .eq("cash_register_id", expandedId!)
        .order("created_at", { ascending: true });
      return data || [];
    },
  });

  const movementTypeLabel = (type: string) => {
    switch (type) {
      case "sale": return "Venda";
      case "withdrawal": return "Retirada";
      case "supply": return "Entrada";
      default: return type;
    }
  };

  const getDiffBadge = (diff: number | null) => {
    if (diff === null || diff === undefined) return <Badge variant="secondary">—</Badge>;
    if (diff === 0) return <Badge className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200 border-0">✅ Bateu</Badge>;
    if (diff > 0) return <Badge className="bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200 border-0">+R$ {diff.toFixed(2)}</Badge>;
    return <Badge className="bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200 border-0">-R$ {Math.abs(diff).toFixed(2)}</Badge>;
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-8 text-center text-muted-foreground">Carregando histórico...</CardContent>
      </Card>
    );
  }

  if (!registers || registers.length === 0) {
    return (
      <Card>
        <CardContent className="p-8 text-center space-y-2">
          <History className="h-12 w-12 mx-auto text-muted-foreground/40" />
          <p className="text-muted-foreground">Nenhum caixa fechado ainda.</p>
          <p className="text-xs text-muted-foreground">O histórico aparecerá aqui após fechar o primeiro caixa.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base flex items-center gap-2">
          <History className="h-4 w-4" />
          Histórico de Caixas
        </CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-8"></TableHead>
              <TableHead>Data</TableHead>
              <TableHead className="text-right">Abertura</TableHead>
              <TableHead className="text-right">Esperado</TableHead>
              <TableHead className="text-right">Declarado</TableHead>
              <TableHead className="text-center">Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {registers.map((reg: any) => {
              const isExpanded = expandedId === reg.id;
              return (
                <Collapsible key={reg.id} open={isExpanded} onOpenChange={() => setExpandedId(isExpanded ? null : reg.id)} asChild>
                  <>
                    <CollapsibleTrigger asChild>
                      <TableRow className="cursor-pointer hover:bg-muted/50">
                        <TableCell className="w-8 px-2">
                          <Button variant="ghost" size="icon" className="h-6 w-6">
                            {isExpanded ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
                          </Button>
                        </TableCell>
                        <TableCell>
                          <div className="text-sm font-medium">
                            {format(new Date(reg.opened_at), "dd/MM/yyyy", { locale: ptBR })}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {format(new Date(reg.opened_at), "HH:mm")} — {reg.closed_at ? format(new Date(reg.closed_at), "HH:mm") : "—"}
                          </div>
                        </TableCell>
                        <TableCell className="text-right text-sm">R$ {Number(reg.opening_amount).toFixed(2)}</TableCell>
                        <TableCell className="text-right text-sm">R$ {Number(reg.expected_amount || 0).toFixed(2)}</TableCell>
                        <TableCell className="text-right text-sm">R$ {Number(reg.closing_amount || 0).toFixed(2)}</TableCell>
                        <TableCell className="text-center">{getDiffBadge(reg.difference)}</TableCell>
                      </TableRow>
                    </CollapsibleTrigger>
                    <CollapsibleContent asChild>
                      <TableRow>
                        <TableCell colSpan={6} className="bg-muted/30 p-4">
                          {expandedMovements && expandedMovements.length > 0 ? (
                            <div className="space-y-1.5">
                              <p className="text-xs font-semibold text-muted-foreground mb-2">Movimentações do turno</p>
                              {expandedMovements.map((m: any) => (
                                <div key={m.id} className="flex items-center justify-between text-sm">
                                  <div className="flex items-center gap-2">
                                    {m.type === "sale" && <ShoppingBag className="h-3.5 w-3.5 text-green-600" />}
                                    {m.type === "withdrawal" && <ArrowDownCircle className="h-3.5 w-3.5 text-destructive" />}
                                    {m.type === "supply" && <ArrowUpCircle className="h-3.5 w-3.5 text-blue-600" />}
                                    <span className="text-xs font-medium">{movementTypeLabel(m.type)}</span>
                                    <span className="text-xs text-muted-foreground truncate max-w-[200px]">{m.description}</span>
                                    <span className="text-xs text-muted-foreground">{format(new Date(m.created_at), "HH:mm")}</span>
                                  </div>
                                  <span className={`text-sm font-medium ${m.type === "withdrawal" ? "text-destructive" : ""}`}>
                                    {m.type === "withdrawal" ? "-" : "+"}R$ {Number(m.amount).toFixed(2)}
                                  </span>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <p className="text-xs text-muted-foreground">Nenhuma movimentação registrada neste turno.</p>
                          )}
                          {reg.notes && (
                            <p className="text-xs text-muted-foreground mt-2 italic">Obs: {reg.notes}</p>
                          )}
                        </TableCell>
                      </TableRow>
                    </CollapsibleContent>
                  </>
                </Collapsible>
              );
            })}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
};
