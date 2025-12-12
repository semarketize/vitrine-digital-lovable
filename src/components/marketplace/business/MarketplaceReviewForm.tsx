import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Star } from "lucide-react";
import { toast } from "sonner";
import { useUnifiedAuth } from "@/hooks/useUnifiedAuth";

interface MarketplaceReviewFormProps {
  storeId: string;
  onCancel: () => void;
  onSuccess: () => void;
}

export function MarketplaceReviewForm({ storeId, onCancel, onSuccess }: MarketplaceReviewFormProps) {
  const [rating, setRating] = useState(0);
  const [hoveredRating, setHoveredRating] = useState(0);
  const [comment, setComment] = useState("");
  const { userId } = useUnifiedAuth();

  const submitMutation = useMutation({
    mutationFn: async () => {
      if (!userId) throw new Error("Usuário não autenticado");
      if (rating === 0) throw new Error("Selecione uma avaliação");

      const { error } = await supabase.from("store_reviews").insert({
        store_id: storeId,
        customer_id: userId,
        rating,
        comment: comment.trim() || null,
      });

      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Avaliação enviada com sucesso!");
      onSuccess();
    },
    onError: (error: Error) => {
      toast.error(error.message || "Erro ao enviar avaliação");
    },
  });

  const displayRating = hoveredRating || rating;

  return (
    <div className="rounded-xl border bg-card p-4 space-y-4">
      <h3 className="font-semibold">Deixe sua avaliação</h3>

      {/* Star rating */}
      <div className="flex items-center gap-2">
        <p className="text-sm text-muted-foreground">Sua nota:</p>
        <div className="flex gap-1">
          {[1, 2, 3, 4, 5].map((star) => (
            <button
              key={star}
              type="button"
              onClick={() => setRating(star)}
              onMouseEnter={() => setHoveredRating(star)}
              onMouseLeave={() => setHoveredRating(0)}
              className="p-1 hover:scale-110 transition-transform"
            >
              <Star
                className={`h-8 w-8 transition-colors ${
                  star <= displayRating
                    ? "fill-yellow-400 text-yellow-400"
                    : "text-muted-foreground"
                }`}
              />
            </button>
          ))}
        </div>
      </div>

      {/* Comment */}
      <Textarea
        placeholder="Conte sua experiência (opcional)"
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        rows={3}
      />

      {/* Actions */}
      <div className="flex gap-2 justify-end">
        <Button variant="outline" onClick={onCancel}>
          Cancelar
        </Button>
        <Button
          onClick={() => submitMutation.mutate()}
          disabled={rating === 0 || submitMutation.isPending}
        >
          {submitMutation.isPending ? "Enviando..." : "Enviar"}
        </Button>
      </div>
    </div>
  );
}
