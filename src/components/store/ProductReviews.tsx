import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { StarRating } from "@/components/ui/star-rating";
import { ReviewForm } from "./ReviewForm";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { CheckCircle, ChevronDown, User, Store } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";

interface ProductReviewsProps {
  productId: string;
  ratingAverage: number;
  ratingCount: number;
}

interface Review {
  id: string;
  rating: number;
  comment: string | null;
  is_verified_purchase: boolean;
  created_at: string;
  store_response: string | null;
  response_at: string | null;
  customer: {
    name: string;
  } | null;
}

export const ProductReviews = ({
  productId,
  ratingAverage,
  ratingCount,
}: ProductReviewsProps) => {
  const [showAll, setShowAll] = useState(false);
  const initialDisplayCount = 5;

  // Check if user is logged in as customer
  const { data: currentCustomer } = useQuery({
    queryKey: ["current-customer"],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return null;

      const { data } = await supabase
        .from("customers")
        .select("id, name")
        .eq("id", user.id)
        .maybeSingle();

      return data;
    },
  });

  // Fetch reviews
  const { data: reviews, refetch: refetchReviews } = useQuery({
    queryKey: ["product-reviews", productId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("product_reviews")
        .select(`
          id,
          rating,
          comment,
          is_verified_purchase,
          created_at,
          store_response,
          response_at,
          customer:customers(name)
        `)
        .eq("product_id", productId)
        .eq("is_approved", true)
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data as Review[];
    },
  });

  // Check if current customer already reviewed
  const existingReview = reviews?.find(
    (review) => currentCustomer && review.customer?.name === currentCustomer.name
  );

  // Calculate rating distribution
  const ratingDistribution = [5, 4, 3, 2, 1].map((star) => {
    const count = reviews?.filter((r) => r.rating === star).length || 0;
    const percentage = ratingCount > 0 ? (count / ratingCount) * 100 : 0;
    return { star, count, percentage };
  });

  const displayedReviews = showAll
    ? reviews
    : reviews?.slice(0, initialDisplayCount);

  return (
    <section className="mt-12 border-t border-border pt-8">
      <h2 className="text-2xl font-bold mb-6 text-foreground">
        Avaliações dos Clientes
      </h2>

      <div className="grid md:grid-cols-3 gap-8">
        {/* Rating Summary */}
        <Card className="p-6">
          <div className="text-center mb-4">
            <div className="text-4xl font-bold text-foreground">
              {ratingAverage > 0 ? ratingAverage.toFixed(1) : "-"}
            </div>
            <StarRating rating={ratingAverage} size="lg" className="justify-center my-2" />
            <div className="text-sm text-muted-foreground">
              {ratingCount} {ratingCount === 1 ? "avaliação" : "avaliações"}
            </div>
          </div>

          <Separator className="my-4" />

          {/* Rating Distribution */}
          <div className="space-y-2">
            {ratingDistribution.map(({ star, count, percentage }) => (
              <div key={star} className="flex items-center gap-2 text-sm">
                <span className="w-4 text-right">{star}</span>
                <StarRating rating={1} maxRating={1} size="sm" />
                <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                  <div
                    className="h-full bg-amber-500 rounded-full transition-all"
                    style={{ width: `${percentage}%` }}
                  />
                </div>
                <span className="w-8 text-right text-muted-foreground">
                  {count}
                </span>
              </div>
            ))}
          </div>
        </Card>

        {/* Reviews List & Form */}
        <div className="md:col-span-2 space-y-6">
          {/* Review Form - Only for logged in customers */}
          {currentCustomer ? (
            <Card className="p-6">
              <h3 className="font-semibold mb-4">
                {existingReview ? "Sua Avaliação" : "Deixe sua Avaliação"}
              </h3>
              <ReviewForm
                productId={productId}
                customerId={currentCustomer.id}
                existingReview={existingReview ? {
                  id: existingReview.id,
                  rating: existingReview.rating,
                  comment: existingReview.comment,
                } : undefined}
                onSuccess={refetchReviews}
              />
            </Card>
          ) : (
            <Card className="p-6 text-center">
              <p className="text-muted-foreground">
                Faça login como cliente para deixar sua avaliação
              </p>
            </Card>
          )}

          {/* Reviews List */}
          {displayedReviews && displayedReviews.length > 0 ? (
            <div className="space-y-4">
              {displayedReviews.map((review) => (
                <Card key={review.id} className="p-4">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center flex-shrink-0">
                      <User className="w-5 h-5 text-muted-foreground" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <span className="font-medium text-foreground">
                          {review.customer?.name || "Cliente"}
                        </span>
                        {review.is_verified_purchase && (
                          <Badge variant="secondary" className="text-xs gap-1">
                            <CheckCircle className="w-3 h-3" />
                            Compra Verificada
                          </Badge>
                        )}
                      </div>
                      <div className="flex items-center gap-2 mb-2">
                        <StarRating rating={review.rating} size="sm" />
                        <span className="text-xs text-muted-foreground">
                          {formatDistanceToNow(new Date(review.created_at), {
                            addSuffix: true,
                            locale: ptBR,
                          })}
                        </span>
                      </div>
                      {review.comment && (
                        <p className="text-sm text-foreground/80">{review.comment}</p>
                      )}
                      
                      {/* Store Response */}
                      {review.store_response && (
                        <div className="mt-3 pl-3 border-l-2 border-primary/30 bg-primary/5 rounded-r-lg p-3">
                          <div className="flex items-center gap-2 mb-1">
                            <Store className="w-4 h-4 text-primary" />
                            <span className="font-medium text-sm text-primary">Resposta da Loja</span>
                            {review.response_at && (
                              <span className="text-xs text-muted-foreground">
                                · {formatDistanceToNow(new Date(review.response_at), {
                                  addSuffix: true,
                                  locale: ptBR,
                                })}
                              </span>
                            )}
                          </div>
                          <p className="text-sm text-foreground/80">{review.store_response}</p>
                        </div>
                      )}
                    </div>
                  </div>
                </Card>
              ))}

              {/* Show More Button */}
              {reviews && reviews.length > initialDisplayCount && !showAll && (
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() => setShowAll(true)}
                >
                  <ChevronDown className="w-4 h-4 mr-2" />
                  Ver mais avaliações ({reviews.length - initialDisplayCount} restantes)
                </Button>
              )}
            </div>
          ) : (
            <Card className="p-6 text-center">
              <p className="text-muted-foreground">
                Ainda não há avaliações para este produto.
                {currentCustomer && " Seja o primeiro a avaliar!"}
              </p>
            </Card>
          )}
        </div>
      </div>
    </section>
  );
};
