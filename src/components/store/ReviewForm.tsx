import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { StarRating } from "@/components/ui/star-rating";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Loader2 } from "lucide-react";

interface ReviewFormProps {
  productId: string;
  customerId: string;
  existingReview?: {
    id: string;
    rating: number;
    comment: string | null;
  };
  onSuccess: () => void;
}

export const ReviewForm = ({
  productId,
  customerId,
  existingReview,
  onSuccess,
}: ReviewFormProps) => {
  const [rating, setRating] = useState(existingReview?.rating || 0);
  const [comment, setComment] = useState(existingReview?.comment || "");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isEditing = !!existingReview;
  const maxCommentLength = 500;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (rating === 0) {
      toast.error("Por favor, selecione uma nota de 1 a 5 estrelas");
      return;
    }

    setIsSubmitting(true);

    try {
      // Check if customer has purchased this product (verified purchase)
      const { data: orderItems } = await supabase
        .from("order_items")
        .select("id, order:orders!inner(customer_id, status)")
        .eq("product_id", productId)
        .limit(1);

      const isVerifiedPurchase = orderItems?.some(
        (item: any) => item.order?.customer_id === customerId && item.order?.status === "converted"
      );

      if (isEditing && existingReview) {
        // Update existing review
        const { error } = await supabase
          .from("product_reviews")
          .update({
            rating,
            comment: comment.trim() || null,
            updated_at: new Date().toISOString(),
          })
          .eq("id", existingReview.id);

        if (error) throw error;
        toast.success("Avaliação atualizada com sucesso!");
      } else {
        // Insert new review
        const { error } = await supabase.from("product_reviews").insert({
          product_id: productId,
          customer_id: customerId,
          rating,
          comment: comment.trim() || null,
          is_verified_purchase: isVerifiedPurchase,
        });

        if (error) {
          if (error.code === "23505") {
            toast.error("Você já avaliou este produto");
            return;
          }
          throw error;
        }
        toast.success("Avaliação enviada com sucesso!");
      }

      onSuccess();
    } catch (error) {
      console.error("Error submitting review:", error);
      toast.error("Erro ao enviar avaliação. Tente novamente.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-sm font-medium mb-2">
          {isEditing ? "Atualizar sua nota" : "Sua nota"}
        </label>
        <StarRating
          rating={rating}
          size="lg"
          interactive
          onRatingChange={setRating}
        />
      </div>

      <div>
        <label className="block text-sm font-medium mb-2">
          Comentário (opcional)
        </label>
        <Textarea
          value={comment}
          onChange={(e) => setComment(e.target.value.slice(0, maxCommentLength))}
          placeholder="Conte sua experiência com este produto..."
          rows={3}
          className="resize-none"
        />
        <div className="text-xs text-muted-foreground mt-1 text-right">
          {comment.length}/{maxCommentLength}
        </div>
      </div>

      <Button type="submit" disabled={isSubmitting || rating === 0}>
        {isSubmitting ? (
          <>
            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            Enviando...
          </>
        ) : isEditing ? (
          "Atualizar Avaliação"
        ) : (
          "Enviar Avaliação"
        )}
      </Button>
    </form>
  );
};
