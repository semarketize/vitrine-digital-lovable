import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Star, MessageSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { MarketplaceReviewForm } from "./MarketplaceReviewForm";
import { useUnifiedAuth } from "@/hooks/useUnifiedAuth";

interface Review {
  id: string;
  rating: number;
  comment: string | null;
  store_response: string | null;
  response_at: string | null;
  created_at: string;
  customer: {
    name: string;
  };
}

interface MarketplaceBusinessReviewsProps {
  storeId: string;
  storeRatingAverage: number;
  storeRatingCount: number;
}

export function MarketplaceBusinessReviews({
  storeId,
  storeRatingAverage,
  storeRatingCount,
}: MarketplaceBusinessReviewsProps) {
  const [showForm, setShowForm] = useState(false);
  const { isCustomer, userId } = useUnifiedAuth();

  const { data: reviews, refetch } = useQuery({
    queryKey: ["store-reviews", storeId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("store_reviews")
        .select(`
          id,
          rating,
          comment,
          store_response,
          response_at,
          created_at,
          customer:customers(name)
        `)
        .eq("store_id", storeId)
        .eq("is_approved", true)
        .order("created_at", { ascending: false })
        .limit(6);

      if (error) throw error;
      return data as unknown as Review[];
    },
  });

  // Check if user already reviewed
  const { data: existingReview } = useQuery({
    queryKey: ["store-review-check", storeId, userId],
    queryFn: async () => {
      if (!userId) return null;
      const { data } = await supabase
        .from("store_reviews")
        .select("id")
        .eq("store_id", storeId)
        .eq("customer_id", userId)
        .maybeSingle();
      return data;
    },
    enabled: !!userId,
  });

  const canReview = isCustomer && !existingReview;

  const renderStars = (rating: number, size: "sm" | "lg" = "sm") => {
    const sizeClass = size === "lg" ? "h-6 w-6" : "h-4 w-4";
    return (
      <div className="flex gap-0.5">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={`${sizeClass} ${
              star <= rating ? "fill-yellow-400 text-yellow-400" : "text-muted-foreground"
            }`}
          />
        ))}
      </div>
    );
  };

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Star className="h-5 w-5 text-yellow-400 fill-yellow-400" />
          <h2 className="text-lg font-semibold">Avaliações</h2>
        </div>
        
        <div className="flex items-center gap-2">
          {renderStars(Math.round(storeRatingAverage), "lg")}
          <span className="font-bold">{storeRatingAverage.toFixed(1)}</span>
          <span className="text-muted-foreground">({storeRatingCount})</span>
        </div>
      </div>

      {/* Review form */}
      {showForm ? (
        <MarketplaceReviewForm
          storeId={storeId}
          onCancel={() => setShowForm(false)}
          onSuccess={() => {
            setShowForm(false);
            refetch();
          }}
        />
      ) : canReview ? (
        <Button
          variant="outline"
          className="w-full"
          onClick={() => setShowForm(true)}
        >
          <MessageSquare className="h-4 w-4 mr-2" />
          Deixar uma avaliação
        </Button>
      ) : null}

      {/* Reviews list */}
      {reviews?.length ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {reviews.map((review) => (
            <div key={review.id} className="rounded-xl border bg-card p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                    <span className="text-primary font-medium">
                      {review.customer?.name?.charAt(0) || "?"}
                    </span>
                  </div>
                  <div>
                    <p className="font-medium text-sm">{review.customer?.name || "Anônimo"}</p>
                    <p className="text-xs text-muted-foreground">
                      {format(new Date(review.created_at), "dd/MM/yyyy", { locale: ptBR })}
                    </p>
                  </div>
                </div>
                {renderStars(review.rating)}
              </div>

              {review.comment && (
                <p className="text-sm text-muted-foreground line-clamp-3">
                  {review.comment}
                </p>
              )}

              {review.store_response && (
                <div className="bg-muted/50 rounded-lg p-3 mt-2">
                  <p className="text-xs font-medium mb-1">Resposta do negócio:</p>
                  <p className="text-sm text-muted-foreground line-clamp-2">
                    {review.store_response}
                  </p>
                </div>
              )}
            </div>
          ))}
        </div>
      ) : (
        <p className="text-center text-muted-foreground py-8">
          Nenhuma avaliação ainda. Seja o primeiro a avaliar!
        </p>
      )}
    </section>
  );
}
