import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Plus, Trash2, Pencil, GripVertical, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { MarketplaceHighlightDialog } from "@/components/admin/MarketplaceHighlightDialog";

interface MarketplaceHighlightsTabProps {
  profileId: string;
  storeId?: string;
}

interface Highlight {
  id: string;
  title: string | null;
  image_url: string;
  destination_type: string;
  destination_url: string | null;
  destination_message: string | null;
  order_position: number;
  is_active: boolean;
}

export function MarketplaceHighlightsTab({ profileId, storeId }: MarketplaceHighlightsTabProps) {
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingHighlight, setEditingHighlight] = useState<Highlight | null>(null);

  // Fetch highlights
  const { data: highlights, isLoading } = useQuery({
    queryKey: ["marketplace-highlights-tab", profileId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("marketplace_highlights")
        .select("*")
        .eq("profile_id", profileId)
        .order("order_position");

      if (error) throw error;
      return data as Highlight[];
    },
    enabled: !!profileId,
  });

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("marketplace_highlights")
        .delete()
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Destaque removido!");
      queryClient.invalidateQueries({ queryKey: ["marketplace-highlights-tab", profileId] });
      queryClient.invalidateQueries({ queryKey: ["marketplace-highlights-count", profileId] });
    },
    onError: () => {
      toast.error("Erro ao remover destaque");
    },
  });

  const handleEdit = (highlight: Highlight) => {
    setEditingHighlight(highlight);
    setDialogOpen(true);
  };

  const handleAdd = () => {
    setEditingHighlight(null);
    setDialogOpen(true);
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-4">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-orange-500" />
              Destaques
            </CardTitle>
            <CardDescription>
              Imagens clicáveis exibidas no estilo "stories" na sua página
            </CardDescription>
          </div>
          <Button onClick={handleAdd}>
            <Plus className="h-4 w-4 mr-2" />
            Adicionar
          </Button>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="grid grid-cols-4 gap-4">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="aspect-square rounded-full bg-muted animate-pulse" />
              ))}
            </div>
          ) : highlights?.length ? (
            <div className="space-y-3">
              {highlights.map((highlight) => (
                <div
                  key={highlight.id}
                  className="flex items-center gap-4 p-3 border rounded-lg hover:bg-muted/50 transition-colors"
                >
                  <GripVertical className="h-5 w-5 text-muted-foreground cursor-grab flex-shrink-0" />
                  <div className="w-14 h-14 rounded-full overflow-hidden bg-muted flex-shrink-0 ring-2 ring-primary/20">
                    <img
                      src={highlight.image_url}
                      alt={highlight.title || "Destaque"}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate">{highlight.title || "Sem título"}</p>
                    <p className="text-sm text-muted-foreground capitalize">
                      {highlight.destination_type.replace("_", " ")}
                    </p>
                  </div>
                  <Badge variant={highlight.is_active ? "default" : "secondary"}>
                    {highlight.is_active ? "Ativo" : "Inativo"}
                  </Badge>
                  <div className="flex gap-2 flex-shrink-0">
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => handleEdit(highlight)}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="destructive"
                      size="icon"
                      onClick={() => deleteMutation.mutate(highlight.id)}
                      disabled={deleteMutation.isPending}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <Sparkles className="w-12 h-12 mx-auto text-muted-foreground mb-3" />
              <h3 className="font-medium mb-1">Nenhum destaque adicionado</h3>
              <p className="text-sm text-muted-foreground mb-4">
                Adicione destaques para chamar atenção dos visitantes
              </p>
              <Button onClick={handleAdd} variant="outline">
                <Plus className="h-4 w-4 mr-2" />
                Criar primeiro destaque
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      <MarketplaceHighlightDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        profileId={profileId}
        storeId={storeId}
        highlight={editingHighlight}
        onSuccess={() => {
          setDialogOpen(false);
          queryClient.invalidateQueries({ queryKey: ["marketplace-highlights-tab", profileId] });
          queryClient.invalidateQueries({ queryKey: ["marketplace-highlights-count", profileId] });
        }}
      />
    </div>
  );
}
