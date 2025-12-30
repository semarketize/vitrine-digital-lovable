import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { VisuallyHidden } from "@radix-ui/react-visually-hidden";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search, X } from "lucide-react";

interface SearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
}

export const SearchModal = ({
  isOpen,
  onClose,
  searchQuery,
  onSearchChange,
}: SearchModalProps) => {
  const handleClear = () => {
    onSearchChange("");
  };

  const handleSearch = () => {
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
            className="absolute top-4 right-4 h-9 w-9 rounded-full hover:bg-slate-100"
          >
            <X className="w-5 h-5 text-slate-500" />
          </Button>

          {/* Content with padding to avoid overlap with close button */}
          <div className="pr-12 mb-4">
            {/* Search input */}
            <div className="relative w-full">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5 pointer-events-none" />
              <Input
                placeholder="O que você está procurando?"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                className="pl-10 pr-4 bg-slate-50 border-slate-200 focus-visible:ring-blue-400 h-12 text-base rounded-xl"
                autoFocus
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    handleSearch();
                  }
                }}
              />
            </div>
          </div>

          {/* If there's a search term */}
          {searchQuery && (
            <div className="space-y-2">
              <p className="text-sm text-slate-500 px-2">
                Buscando por "{searchQuery}"...
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={handleClear}
                className="w-full justify-start"
              >
                <X className="w-4 h-4 mr-2" />
                Limpar busca
              </Button>
            </div>
          )}

          {/* Search button */}
          <div className="mt-4 pt-4 border-t border-slate-100">
            <Button
              onClick={handleSearch}
              className="w-full bg-blue-600 hover:bg-blue-700 h-12 rounded-xl"
            >
              Buscar Produtos
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
