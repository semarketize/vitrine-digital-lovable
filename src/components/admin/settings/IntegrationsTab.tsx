import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { toast } from "sonner";
import { Copy, Plus, Trash2, KeyRound, Plug } from "lucide-react";

const PROJECT_REF = (import.meta.env.VITE_SUPABASE_PROJECT_ID as string) || "";
const FUNCTIONS_BASE = `https://${PROJECT_REF}.supabase.co/functions/v1`;

async function sha256Hex(input: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(input));
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function generateApiKey(): string {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  let body = "";
  for (let i = 0; i < 32; i++) {
    body += alphabet[bytes[i % bytes.length] % alphabet.length];
  }
  return `mktz_${body}`;
}

export function IntegrationsTab() {
  const queryClient = useQueryClient();
  const [generating, setGenerating] = useState(false);
  const [newKeyValue, setNewKeyValue] = useState<string | null>(null);
  const [keyName, setKeyName] = useState("Marketize");

  const { data: keys, isLoading } = useQuery({
    queryKey: ["external-api-keys"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("external_api_keys")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });

  const handleGenerate = async () => {
    setGenerating(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        toast.error("Você precisa estar logado");
        return;
      }
      const apiKey = generateApiKey();
      const key_hash = await sha256Hex(apiKey);
      const key_prefix = apiKey.slice(0, 12);

      const { error } = await supabase.from("external_api_keys").insert({
        user_id: user.id,
        name: keyName || "Marketize",
        key_hash,
        key_prefix,
      });
      if (error) throw error;

      setNewKeyValue(apiKey);
      queryClient.invalidateQueries({ queryKey: ["external-api-keys"] });
    } catch (e: any) {
      toast.error(e.message || "Erro ao gerar chave");
    } finally {
      setGenerating(false);
    }
  };

  const handleRevoke = async (id: string) => {
    if (!confirm("Tem certeza que deseja revogar esta chave? Aplicativos conectados perderão acesso imediatamente.")) return;
    const { error } = await supabase
      .from("external_api_keys")
      .update({ revoked_at: new Date().toISOString() })
      .eq("id", id);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Chave revogada");
    queryClient.invalidateQueries({ queryKey: ["external-api-keys"] });
  };

  const copy = async (text: string, label = "Copiado!") => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(label);
    } catch {
      toast.error("Não foi possível copiar");
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Plug className="w-5 h-5" /> Marketize
          </CardTitle>
          <CardDescription>
            Conecte sua loja ao Marketize para análises avançadas e marketing automático.
            Gere uma chave de API abaixo e cole no painel do Marketize.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="rounded-md border bg-muted/30 p-4 space-y-2 text-sm">
            <div className="font-medium">Como conectar</div>
            <ol className="list-decimal ml-4 space-y-1 text-muted-foreground">
              <li>Clique em <strong>Gerar API key</strong> abaixo e copie o valor (será mostrado uma única vez).</li>
              <li>No Marketize, vá em <strong>Configurações → Meus apps → Vitrine Digital → Conectar</strong>.</li>
              <li>Cole a URL da API e a chave gerada.</li>
            </ol>
            <div className="pt-2">
              <Label className="text-xs">URL da API</Label>
              <div className="flex gap-2 mt-1">
                <Input readOnly value={FUNCTIONS_BASE} className="font-mono text-xs" />
                <Button variant="outline" size="icon" onClick={() => copy(FUNCTIONS_BASE, "URL copiada")}>
                  <Copy className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </div>

          <div className="flex gap-2 items-end">
            <div className="flex-1">
              <Label className="text-xs">Nome da integração</Label>
              <Input value={keyName} onChange={(e) => setKeyName(e.target.value)} placeholder="Marketize" />
            </div>
            <Button onClick={handleGenerate} disabled={generating}>
              <Plus className="w-4 h-4" /> Gerar API key
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <KeyRound className="w-4 h-4" /> Chaves ativas
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-sm text-muted-foreground">Carregando...</div>
          ) : !keys || keys.length === 0 ? (
            <div className="text-sm text-muted-foreground">Nenhuma chave gerada ainda.</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nome</TableHead>
                  <TableHead>Chave</TableHead>
                  <TableHead>Último uso</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {keys.map((k: any) => (
                  <TableRow key={k.id}>
                    <TableCell>{k.name}</TableCell>
                    <TableCell className="font-mono text-xs">{k.key_prefix}…</TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {k.last_used_at ? new Date(k.last_used_at).toLocaleString("pt-BR") : "Nunca"}
                    </TableCell>
                    <TableCell>
                      {k.revoked_at ? (
                        <Badge variant="destructive">Revogada</Badge>
                      ) : (
                        <Badge>Ativa</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      {!k.revoked_at && (
                        <Button variant="ghost" size="sm" onClick={() => handleRevoke(k.id)}>
                          <Trash2 className="w-4 h-4" /> Revogar
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Dialog open={!!newKeyValue} onOpenChange={(o) => !o && setNewKeyValue(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Sua nova API key</DialogTitle>
            <DialogDescription>
              Esta é a única vez que você verá esta chave. Copie agora e guarde em local seguro.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="flex gap-2">
              <Input readOnly value={newKeyValue ?? ""} className="font-mono text-xs" />
              <Button onClick={() => newKeyValue && copy(newKeyValue, "Chave copiada")}>
                <Copy className="w-4 h-4" /> Copiar
              </Button>
            </div>
            <div className="text-xs text-muted-foreground">
              Cole esta chave no painel do Marketize, junto com a URL: <code className="font-mono">{FUNCTIONS_BASE}</code>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setNewKeyValue(null)}>Fechar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
