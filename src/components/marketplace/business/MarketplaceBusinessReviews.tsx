import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Star, MessageSquare, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { MarketplaceReviewForm } from "./MarketplaceReviewForm";
import { useUnifiedAuth } from "@/hooks/useUnifiedAuth";
import { cn } from "@/lib/utils";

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
  const [showAll, setShowAll] = useState(false);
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
        .limit(10);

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
  const displayedReviews = showAll ? reviews : reviews?.slice(0, 3);

  const renderStars = (rating: number) => {
    return (
      <div className="flex gap-0.5">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={cn(
              "h-4 w-4",
              star <= rating ? "fill-yellow-400 text-yellow-400" : "text-muted-foreground/30"
            )}
          />
        ))}
      </div>
    );
  };

  return (
    <section className="space-y-6">
      {/* Header with Rating Summary */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <Star className="h-6 w-6 fill-yellow-400 text-yellow-400" />
            <span className="text-2xl font-bold">{storeRatingAverage.toFixed(1)}</span>
          </div>
          <div className="text-sm text-muted-foreground">
            {storeRatingCount} {storeRatingCount === 1 ? 'avaliação' : 'avaliações'}
          </div>
        </div>

        {canReview && !showForm && (
          <Button
            variant="outline"
            size="sm"
            className="gap-2"
            onClick={() => setShowForm(true)}
          >
            <MessageSquare className="h-4 w-4" />
            Avaliar
          </Button>
        )}
      </div>

      {/* Review form */}
      {showForm && (
        <div className="p-4 rounded-xl border bg-card">
          <MarketplaceReviewForm
            storeId={storeId}
            onCancel={() => setShowForm(false)}
            onSuccess={() => {
              setShowForm(false);
              refetch();
            }}
          />
        </div>
      )}

      {/* Reviews list */}
      {displayedReviews?.length ? (
        <div className="space-y-4">
          {displayedReviews.map((review) => (
            <div key={review.id} className="p-4 rounded-xl border bg-card space-y-3">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center">
                    <span className="text-primary font-semibold">
                      {review.customer?.name?.charAt(0).toUpperCase() || "?"}
                    </span>
                  </div>
                  <div>
                    <p className="font-medium text-sm">{review.customer?.name || "Anônimo"}</p>
                    <p className="text-xs text-muted-foreground">
                      {format(new Date(review.created_at), "d 'de' MMMM, yyyy", { locale: ptBR })}
                    </p>
                  </div>
                </div>
                {renderStars(review.rating)}
              </div>

              {review.comment && (
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {review.comment}
                </p>
              )}

              {review.store_response && (
                <div className="bg-muted/50 rounded-lg p-3 border-l-2 border-primary/30">
                  <p className="text-xs font-medium text-primary mb-1">Resposta do negócio</p>
                  <p className="text-sm text-muted-foreground">
                    {review.store_response}
                  </p>
                </div>
              )}
            </div>
          ))}

          {/* Show more button */}
          {reviews && reviews.length > 3 && !showAll && (
            <Button
              variant="ghost"
              className="w-full text-primary hover:text-primary/80 gap-2"
              onClick={() => setShowAll(true)}
            >
              Ver todas as avaliações
              <ChevronRight className="h-4 w-4" />
            </Button>
          )}
        </div>
      ) : !showForm && (
        <div className="text-center py-8 px-4 rounded-xl bg-muted/30">
          <MessageSquare className="h-10 w-10 mx-auto text-muted-foreground/50 mb-3" />
          <p className="text-muted-foreground text-sm">
            Seja o primeiro a avaliar este negócio!
          </p>
          {canReview && (
            <Button
              variant="link"
              className="mt-2 text-primary"
              onClick={() => setShowForm(true)}
            >
              Deixar uma avaliação
            </Button>
          )}
        </div>
      )}
    </section>
  );
}
