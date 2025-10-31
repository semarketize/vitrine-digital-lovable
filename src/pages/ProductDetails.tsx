import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { SEOHead } from "@/components/SEOHead";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Minus, Plus, Share2 } from "lucide-react";
import { toast } from "sonner";

const ProductDetails = () => {
  const { slug, productId } = useParams();
  const navigate = useNavigate();
  const [quantity, setQuantity] = useState(1);
  const [selectedColor, setSelectedColor] = useState<string>("");
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);

  // Fetch store data
  const { data: store } = useQuery({
    queryKey: ["store", slug],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("stores")
        .select("*")
        .eq("slug", slug)
        .single();
      if (error) throw error;
      return data;
    },
  });

  // Fetch product data
  const { data: product, isLoading } = useQuery({
    queryKey: ["product", productId],
    enabled: !!productId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select("*, product_images(*), product_categories(*)")
        .eq("id", productId)
        .single();
      if (error) throw error;
      return data;
    },
  });

  const primaryColor = store?.primary_color || "#2563eb";

  const handleAddToCart = () => {
    if (!product) return;
    
    if (product.colors && product.colors.length > 0 && !selectedColor) {
      toast.error("Por favor, selecione uma cor");
      return;
    }

    const cartItem = {
      ...product,
      selectedColor,
      quantity,
    };

    // Get existing cart from localStorage
    const existingCart = JSON.parse(localStorage.getItem("cart") || "[]");
    const existingItemIndex = existingCart.findIndex(
      (item: any) =>
        item.id === product.id &&
        item.selectedColor === selectedColor
    );

    if (existingItemIndex > -1) {
      existingCart[existingItemIndex].quantity += quantity;
    } else {
      existingCart.push(cartItem);
    }

    localStorage.setItem("cart", JSON.stringify(existingCart));
    
    toast.success("Produto adicionado ao carrinho!");
    navigate(`/store/${slug}`);
  };

  const handleShare = async () => {
    const url = window.location.href;
    
    if (navigator.share) {
      try {
        await navigator.share({
          title: product?.name,
          text: product?.description,
          url: url,
        });
      } catch (error) {
        console.log("Error sharing:", error);
      }
    } else {
      try {
        await navigator.clipboard.writeText(url);
        toast.success("Link copiado para a área de transferência!");
      } catch (error) {
        toast.error("Erro ao copiar link");
      }
    }
  };

  const discountPercent =
    product?.original_price && product.original_price > product.current_price
      ? Math.round(
          ((product.original_price - product.current_price) /
            product.original_price) *
            100
        )
      : 0;

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary" />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p>Produto não encontrado</p>
      </div>
    );
  }

  const images = product.product_images || [];
  const currentImage = images[selectedImageIndex]?.image_url || "";

  return (
    <>
      <SEOHead
        title={`${product.name} - ${store?.name}`}
        description={product.description || ""}
      />

      <div className="min-h-screen bg-slate-50">
        {/* Header */}
        <header className="bg-white border-b sticky top-0 z-10">
          <div className="container mx-auto px-4 py-4">
            <div className="flex items-center gap-4">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => navigate(`/store/${slug}`)}
              >
                <ArrowLeft className="h-5 w-5" />
              </Button>
              <div className="flex-1">
                <h1 className="font-bold text-lg">{store?.name}</h1>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={handleShare}
              >
                <Share2 className="h-5 w-5" />
              </Button>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <div className="container mx-auto px-4 py-6">
          <div className="grid md:grid-cols-2 gap-8 max-w-6xl mx-auto">
            {/* Product Images */}
            <div className="space-y-4">
              {/* Main Image */}
              <div className="aspect-square bg-white rounded-lg overflow-hidden border border-slate-200">
                <img
                  src={currentImage}
                  alt={product.name}
                  className="w-full h-full object-cover"
                />
              </div>

              {/* Thumbnail Images */}
              {images.length > 1 && (
                <div className="flex gap-2 overflow-x-auto pb-2">
                  {images.map((img: any, index: number) => (
                    <button
                      key={img.id}
                      onClick={() => setSelectedImageIndex(index)}
                      className={`flex-shrink-0 w-20 h-20 rounded-lg overflow-hidden border-2 transition-all ${
                        selectedImageIndex === index
                          ? "border-slate-900"
                          : "border-slate-200"
                      }`}
                    >
                      <img
                        src={img.image_url}
                        alt={`${product.name} ${index + 1}`}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Product Info */}
            <div className="bg-white rounded-lg p-6 space-y-6 h-fit">
              {/* Product Name */}
              <div>
                <h2 className="text-2xl font-bold text-slate-900">
                  {product.name}
                </h2>
                {product.product_categories?.name && (
                  <p className="text-sm text-slate-500 mt-1">
                    {product.product_categories.name}
                  </p>
                )}
              </div>

              {/* Price */}
              <div className="space-y-2">
                {discountPercent > 0 && (
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-slate-500 line-through">
                      R$ {product.original_price?.toFixed(2).replace('.', ',')}
                    </span>
                    <span className="bg-red-500 text-white text-xs font-semibold px-2 py-0.5 rounded">
                      -{discountPercent}%
                    </span>
                  </div>
                )}
                <div className="flex items-baseline gap-2">
                  <span
                    className="text-4xl font-bold"
                    style={{ color: primaryColor }}
                  >
                    R$ {product.current_price.toFixed(2).replace('.', ',')}
                  </span>
                </div>
                {product.payment_conditions && (
                  <p className="text-sm text-slate-600">
                    {product.payment_conditions}
                  </p>
                )}
              </div>

              {/* Description */}
              {product.description && (
                <div>
                  <h3 className="font-semibold text-slate-900 mb-2">Descrição</h3>
                  <p className="text-slate-600 text-sm leading-relaxed">
                    {product.description}
                  </p>
                </div>
              )}

              {/* Colors */}
              {product.colors && product.colors.length > 0 && (
                <div>
                  <h3 className="font-semibold text-slate-900 mb-3">
                    Cores disponíveis
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {product.colors.map((color: string) => (
                      <button
                        key={color}
                        onClick={() => setSelectedColor(color)}
                        className={`w-10 h-10 rounded-full border-2 transition-all ${
                          selectedColor === color
                            ? "border-slate-900 scale-110"
                            : "border-slate-200"
                        }`}
                        style={{ backgroundColor: color }}
                        title={color}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Stock Status */}
              {product.stock_quantity !== null && (
                <div>
                  {product.stock_quantity > 0 && product.stock_quantity <= 5 && (
                    <p className="text-orange-600 text-sm font-medium">
                      Apenas {product.stock_quantity} unidades disponíveis
                    </p>
                  )}
                  {product.stock_quantity === 0 && (
                    <p className="text-red-600 text-sm font-medium">
                      Produto esgotado
                    </p>
                  )}
                </div>
              )}

              {/* Quantity Selector */}
              <div>
                <h3 className="font-semibold text-slate-900 mb-3">Quantidade</h3>
                <div className="flex items-center gap-4">
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    disabled={quantity <= 1}
                  >
                    <Minus className="h-4 w-4" />
                  </Button>
                  <span className="text-xl font-semibold w-12 text-center">
                    {quantity}
                  </span>
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => setQuantity(quantity + 1)}
                    disabled={
                      product.stock_quantity !== null &&
                      quantity >= product.stock_quantity
                    }
                  >
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              {/* Add to Cart Button */}
              <Button
                onClick={handleAddToCart}
                disabled={product.stock_quantity === 0}
                className="w-full h-12 text-base font-semibold text-white"
                style={
                  product.stock_quantity !== 0
                    ? { backgroundColor: primaryColor }
                    : {}
                }
              >
                {product.stock_quantity === 0
                  ? "Produto Esgotado"
                  : "Adicionar ao Carrinho"}
              </Button>

              {/* Delivery Info */}
              <div className="border-t pt-4 space-y-2">
                <p className="text-sm text-slate-600">
                  ✓ Frete e prazo de entrega calculados no checkout
                </p>
                <p className="text-sm text-slate-600">
                  ✓ Garantia de qualidade
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default ProductDetails;
