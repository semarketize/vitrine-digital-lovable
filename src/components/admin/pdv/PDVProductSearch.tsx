import { useState, useRef, useEffect } from "react";
import { Search, Plus } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useDebounce } from "@/hooks/useDebounce";
import { useAdminStore } from "@/hooks/useAdminStore";

interface Product {
  id: string;
  name: string;
  current_price: number;
  original_price: number | null;
  stock_quantity: number | null;
  product_images: { image_url: string }[];
}

interface PDVProductSearchProps {
  onAddProduct: (product: Product) => void;
}

export const PDVProductSearch = ({ onAddProduct }: PDVProductSearchProps) => {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Product[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const debouncedQuery = useDebounce(query, 300);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const { store } = useAdminStore();
  const storeId = store?.id;

  useEffect(() => {
    if (!debouncedQuery || debouncedQuery.length < 2 || !storeId) {
      setResults([]);
      setIsOpen(false);
      return;
    }

    const search = async () => {
      setLoading(true);
      const { data } = await supabase
        .from("products")
        .select("id, name, current_price, original_price, stock_quantity, product_images(image_url)")
        .eq("store_id", storeId)
        .eq("is_active", true)
        .ilike("name", `%${debouncedQuery}%`)
        .order("name")
        .limit(10);

      setResults(data || []);
      setIsOpen(true);
      setLoading(false);
    };

    search();
  }, [debouncedQuery, storeId]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSelect = (product: Product) => {
    onAddProduct(product);
    setQuery("");
    setResults([]);
    setIsOpen(false);
    inputRef.current?.focus();
  };

  return (
    <div ref={wrapperRef} className="relative">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          ref={inputRef}
          placeholder="Buscar produto por nome..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="pl-10 h-12 text-base"
          autoFocus
        />
      </div>

      {isOpen && (
        <div className="absolute z-50 w-full mt-1 bg-popover border rounded-lg shadow-lg max-h-72 overflow-y-auto">
          {loading ? (
            <div className="p-4 text-center text-sm text-muted-foreground">Buscando...</div>
          ) : results.length === 0 ? (
            <div className="p-4 text-center text-sm text-muted-foreground">Nenhum produto encontrado</div>
          ) : (
            results.map((product) => (
              <button
                key={product.id}
                onClick={() => handleSelect(product)}
                className="w-full flex items-center gap-3 p-3 hover:bg-accent text-left transition-colors"
              >
                {product.product_images?.[0]?.image_url ? (
                  <img src={product.product_images[0].image_url} alt="" className="w-10 h-10 rounded object-cover" />
                ) : (
                  <div className="w-10 h-10 rounded bg-muted flex items-center justify-center text-xs text-muted-foreground">
                    Img
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{product.name}</p>
                  <p className="text-xs text-muted-foreground">
                    R$ {product.current_price?.toFixed(2)}
                    {product.stock_quantity != null && ` • Estoque: ${product.stock_quantity}`}
                  </p>
                </div>
                <Plus className="h-4 w-4 text-primary shrink-0" />
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
};
