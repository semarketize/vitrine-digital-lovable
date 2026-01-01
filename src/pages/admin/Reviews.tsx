import { useState } from "react";
import { SEOHead } from "@/components/SEOHead";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { StarRating } from "@/components/ui/star-rating";
import { toast } from "sonner";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";
import {
  Star,
  Search,
  CheckCircle,
  XCircle,
  Clock,
  MessageSquare,
  Package,
  Filter,
  RefreshCw,
  Reply,
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

interface Review {
  id: string;
  rating: number;
  comment: string | null;
  is_verified_purchase: boolean;
  is_approved: boolean;
  created_at: string;
  store_response: string | null;
  response_at: string | null;
  customer: { name: string } | null;
  product: { id: string; name: string } | null;
}

const Reviews = () => {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [filterRating, setFilterRating] = useState<string>("all");
  const [responseDialogOpen, setResponseDialogOpen] = useState(false);
  const [selectedReview, setSelectedReview] = useState<Review | null>(null);
  const [responseText, setResponseText] = useState("");

  // Get user
  const { data: user } = useQuery({
    queryKey: ["user"],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      return user;
    },
  });

  // Get store
  const { data: store } = useQuery({
    queryKey: ["store", user?.id],
    enabled: !!user?.id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("stores")
        .select("id")
        .eq("user_id", user!.id)
        .maybeSingle();

      if (error) throw error;
      return data;
    },
  });

  // Fetch all reviews for store's products
  const { data: reviews, isLoading, refetch } = useQuery({
    queryKey: ["admin-reviews", store?.id],
    enabled: !!store?.id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("product_reviews")
        .select(`
          id,
          rating,
          comment,
          is_verified_purchase,
          is_approved,
          created_at,
          store_response,
          response_at,
          customer:customers(name),
          product:products!inner(id, name, store_id)
        `)
        .eq("product.store_id", store!.id)
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data as unknown as Review[];
    },
  });

  // Toggle approval mutation
  const toggleApprovalMutation = useMutation({
    mutationFn: async ({ reviewId, isApproved }: { reviewId: string; isApproved: boolean }) => {
      const { error } = await supabase
        .from("product_reviews")
        .update({ is_approved: isApproved })
        .eq("id", reviewId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-reviews"] });
      toast.success("Status da avaliação atualizado!");
    },
    onError: () => {
      toast.error("Erro ao atualizar avaliação");
    },
  });

  // Response mutation
  const responseMutation = useMutation({
    mutationFn: async ({ reviewId, response }: { reviewId: string; response: string }) => {
      const { error } = await supabase
        .from("product_reviews")
        .update({ 
          store_response: response.trim() || null,
          response_at: response.trim() ? new Date().toISOString() : null
        })
        .eq("id", reviewId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-reviews"] });
      setResponseDialogOpen(false);
      setSelectedReview(null);
      setResponseText("");
      toast.success("Resposta salva com sucesso!");
    },
    onError: () => {
      toast.error("Erro ao salvar resposta");
    },
  });

  const handleOpenResponse = (review: Review) => {
    setSelectedReview(review);
    setResponseText(review.store_response || "");
    setResponseDialogOpen(true);
  };

  // Calculate stats
  const stats = {
    total: reviews?.length || 0,
    approved: reviews?.filter((r) => r.is_approved).length || 0,
    pending: reviews?.filter((r) => !r.is_approved).length || 0,
    averageRating: reviews?.length
      ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
      : "0",
  };

  // Filter reviews
  const filteredReviews = reviews?.filter((review) => {
    const matchesSearch =
      !searchTerm ||
      review.product?.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      review.customer?.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      review.comment?.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus =
      filterStatus === "all" ||
      (filterStatus === "approved" && review.is_approved) ||
      (filterStatus === "pending" && !review.is_approved);

    const matchesRating =
      filterRating === "all" || review.rating === parseInt(filterRating);

    return matchesSearch && matchesStatus && matchesRating;
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
        <Skeleton className="h-96" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <SEOHead
        title="Avaliações - Admin"
        description="Gerencie as avaliações dos seus produtos"
        noindex={true}
      />
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
            <span className="text-gradient-primary">Avaliações</span>
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            Gerencie as avaliações dos seus produtos
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => refetch()} className="shadow-sm hover:shadow-md transition-all">
          <RefreshCw className="w-4 h-4 mr-2" />
          Atualizar
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <Card className="group hover:shadow-md transition-all duration-200 hover:-translate-y-0.5">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-primary/10 text-primary group-hover:bg-primary group-hover:text-white transition-colors">
                <MessageSquare className="w-5 h-5" />
              </div>
              <div>
                <p className="text-2xl font-bold tracking-tight">{stats.total}</p>
                <p className="text-xs text-muted-foreground">Total</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="group hover:shadow-md transition-all duration-200 hover:-translate-y-0.5">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-green-500/10 text-green-600 group-hover:bg-green-500 group-hover:text-white transition-colors">
                <CheckCircle className="w-5 h-5" />
              </div>
              <div>
                <p className="text-2xl font-bold tracking-tight">{stats.approved}</p>
                <p className="text-xs text-muted-foreground">Aprovadas</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="group hover:shadow-md transition-all duration-200 hover:-translate-y-0.5">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-amber-500/10 text-amber-600 group-hover:bg-amber-500 group-hover:text-white transition-colors">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <p className="text-2xl font-bold tracking-tight">{stats.pending}</p>
                <p className="text-xs text-muted-foreground">Pendentes</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="group hover:shadow-md transition-all duration-200 hover:-translate-y-0.5">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-amber-500/10 text-amber-500 group-hover:bg-amber-500 group-hover:text-white transition-colors">
                <Star className="w-5 h-5" />
              </div>
              <div>
                <p className="text-2xl font-bold tracking-tight">{stats.averageRating}</p>
                <p className="text-xs text-muted-foreground">Média</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Buscar por produto, cliente ou comentário..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9"
              />
            </div>

            <Select value={filterStatus} onValueChange={setFilterStatus}>
              <SelectTrigger className="w-full sm:w-40">
                <Filter className="w-4 h-4 mr-2" />
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                <SelectItem value="approved">Aprovadas</SelectItem>
                <SelectItem value="pending">Pendentes</SelectItem>
              </SelectContent>
            </Select>

            <Select value={filterRating} onValueChange={setFilterRating}>
              <SelectTrigger className="w-full sm:w-32">
                <Star className="w-4 h-4 mr-2" />
                <SelectValue placeholder="Nota" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas</SelectItem>
                <SelectItem value="5">5 estrelas</SelectItem>
                <SelectItem value="4">4 estrelas</SelectItem>
                <SelectItem value="3">3 estrelas</SelectItem>
                <SelectItem value="2">2 estrelas</SelectItem>
                <SelectItem value="1">1 estrela</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Reviews Table */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">
            Avaliações ({filteredReviews?.length || 0})
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {filteredReviews && filteredReviews.length > 0 ? (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Produto</TableHead>
                    <TableHead>Cliente</TableHead>
                    <TableHead>Nota</TableHead>
                    <TableHead className="hidden md:table-cell">Comentário</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="hidden sm:table-cell">Data</TableHead>
                    <TableHead className="text-right">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredReviews.map((review) => (
                    <TableRow key={review.id}>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Package className="w-4 h-4 text-muted-foreground hidden sm:block" />
                          <span className="font-medium text-sm truncate max-w-[120px] sm:max-w-[180px]">
                            {review.product?.name || "Produto removido"}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <span className="text-sm truncate max-w-[100px]">
                            {review.customer?.name || "Anônimo"}
                          </span>
                          {review.is_verified_purchase && (
                            <Badge variant="secondary" className="text-[10px] px-1 hidden sm:inline-flex">
                              <CheckCircle className="w-2.5 h-2.5 mr-0.5" />
                              Verificado
                            </Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <StarRating rating={review.rating} size="sm" />
                      </TableCell>
                      <TableCell className="hidden md:table-cell">
                        <p className="text-sm text-muted-foreground truncate max-w-[200px]">
                          {review.comment || "-"}
                        </p>
                      </TableCell>
                      <TableCell>
                        {review.is_approved ? (
                          <Badge variant="outline" className="text-green-600 border-green-200 bg-green-50">
                            Aprovada
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="text-amber-600 border-amber-200 bg-amber-50">
                            Pendente
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="hidden sm:table-cell">
                        <span className="text-xs text-muted-foreground">
                          {formatDistanceToNow(new Date(review.created_at), {
                            addSuffix: true,
                            locale: ptBR,
                          })}
                        </span>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8"
                            onClick={() => handleOpenResponse(review)}
                          >
                            <Reply className="w-4 h-4 sm:mr-1" />
                            <span className="hidden sm:inline">
                              {review.store_response ? "Editar" : "Responder"}
                            </span>
                          </Button>
                          {review.is_approved ? (
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-8 text-red-600 hover:text-red-700 hover:bg-red-50"
                              onClick={() =>
                                toggleApprovalMutation.mutate({
                                  reviewId: review.id,
                                  isApproved: false,
                                })
                              }
                            >
                              <XCircle className="w-4 h-4 sm:mr-1" />
                              <span className="hidden sm:inline">Reprovar</span>
                            </Button>
                          ) : (
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-8 text-green-600 hover:text-green-700 hover:bg-green-50"
                              onClick={() =>
                                toggleApprovalMutation.mutate({
                                  reviewId: review.id,
                                  isApproved: true,
                                })
                              }
                            >
                              <CheckCircle className="w-4 h-4 sm:mr-1" />
                              <span className="hidden sm:inline">Aprovar</span>
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <MessageSquare className="w-12 h-12 text-muted-foreground/50 mb-4" />
              <p className="text-muted-foreground font-medium">
                Nenhuma avaliação encontrada
              </p>
              <p className="text-sm text-muted-foreground mt-1">
                As avaliações dos seus produtos aparecerão aqui
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Response Dialog */}
      <Dialog open={responseDialogOpen} onOpenChange={setResponseDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Responder Avaliação</DialogTitle>
            <DialogDescription className="sr-only">
              Formulário para responder à avaliação do cliente
            </DialogDescription>
          </DialogHeader>
          
          {selectedReview && (
            <div className="space-y-4">
              {/* Original Review */}
              <div className="bg-muted/50 rounded-lg p-4 space-y-2">
                <div className="flex items-center gap-2">
                  <span className="font-medium text-sm">
                    {selectedReview.customer?.name || "Cliente"}
                  </span>
                  <StarRating rating={selectedReview.rating} size="sm" />
                </div>
                {selectedReview.comment && (
                  <p className="text-sm text-muted-foreground">
                    "{selectedReview.comment}"
                  </p>
                )}
                <p className="text-xs text-muted-foreground">
                  Produto: {selectedReview.product?.name}
                </p>
              </div>

              {/* Response Textarea */}
              <div className="space-y-2">
                <label className="text-sm font-medium">Sua resposta</label>
                <Textarea
                  placeholder="Escreva sua resposta para o cliente..."
                  value={responseText}
                  onChange={(e) => setResponseText(e.target.value)}
                  rows={4}
                  maxLength={500}
                />
                <p className="text-xs text-muted-foreground text-right">
                  {responseText.length}/500
                </p>
              </div>
            </div>
          )}

          <DialogFooter className="gap-2">
            {selectedReview?.store_response && (
              <Button
                variant="outline"
                onClick={() => {
                  if (selectedReview) {
                    responseMutation.mutate({ reviewId: selectedReview.id, response: "" });
                  }
                }}
                disabled={responseMutation.isPending}
                className="text-red-600"
              >
                Remover Resposta
              </Button>
            )}
            <Button
              onClick={() => {
                if (selectedReview) {
                  responseMutation.mutate({ reviewId: selectedReview.id, response: responseText });
                }
              }}
              disabled={responseMutation.isPending || !responseText.trim()}
            >
              {responseMutation.isPending ? "Salvando..." : "Salvar Resposta"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Reviews;
