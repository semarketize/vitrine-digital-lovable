import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { VisuallyHidden } from "@radix-ui/react-visually-hidden";
import { Button } from "@/components/ui/button";
import { X } from "lucide-react";
import { StoreSearchAutocomplete } from "./StoreSearchAutocomplete";

interface Product {
  id: string;
  name: string;
  current_price: number;
  original_price?: number | null;
  product_images?: { image_url: string }[];
}

interface SearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  products?: Product[];
  onProductClick?: (product: Product) => void;
}

export const SearchModal = ({
  isOpen,
  onClose,
  searchQuery,
  onSearchChange,
  products = [],
  onProductClick,
}: SearchModalProps) => {
  const handleProductSelect = (product: Product) => {
    onProductClick?.(product);
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md p-0 gap-0 bg-transparent border-0 shadow-none [&>button]:hidden">
        <VisuallyHidden>
          <DialogTitle>Buscar Produtos</DialogTitle>
          <DialogDescription>Pesquise por produtos na loja</DialogDescription>
        </VisuallyHidden>
        <div className="w-full bg-white rounded-2xl p-6 shadow-2xl relative">
          {/* Close button - positioned with better spacing */}
          <Button
            variant="ghost"
            size="icon"
            onClick={onClose}
            className="absolute top-4 right-4 h-9 w-9 rounded-full hover:bg-slate-100 z-10"
          >
            <X className="w-5 h-5 text-slate-500" />
          </Button>

          {/* Content with padding to avoid overlap with close button */}
          <div className="pr-12 mb-2">
            <h3 className="text-lg font-semibold text-slate-900 mb-4">Buscar Produtos</h3>
            {/* Search input with autocomplete */}
            <StoreSearchAutocomplete
              products={products}
              value={searchQuery}
              onChange={onSearchChange}
              onProductClick={handleProductSelect}
              placeholder="O que você está procurando?"
              autoFocus
              inputClassName="bg-slate-50 border-slate-200 focus-visible:ring-blue-400 h-12 text-base rounded-xl"
            />
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};