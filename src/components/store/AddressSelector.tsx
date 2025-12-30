import { useState } from "react";
import { MapPin, Plus, Navigation, Loader2, ChevronDown, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { AddressCard } from "@/components/customer/AddressCard";
import { AddressForm } from "@/components/customer/AddressForm";
import { useCustomerAddresses, CustomerAddress, AddressFormData } from "@/hooks/useCustomerAddresses";
import { useCustomerAuth } from "@/hooks/useCustomerAuth";
import { getCityFromZipCode, formatZipCode } from "@/lib/shipping";
import { getCurrentPosition, reverseGeocode } from "@/lib/geolocation";
import { toast } from "sonner";

interface AddressSelectorProps {
  onAddressSelect: (address: {
    zip_code: string;
    full_address: string;
  }) => void;
  selectedZipCode?: string;
  selectedAddress?: string;
}

export const AddressSelector = ({
  onAddressSelect,
  selectedZipCode,
  selectedAddress,
}: AddressSelectorProps) => {
  const { isAuthenticated } = useCustomerAuth();
  const { addresses, addAddress, isAdding, updateAddress, isUpdating } = useCustomerAddresses();
  
  const [isExpanded, setIsExpanded] = useState(false);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingAddress, setEditingAddress] = useState<CustomerAddress | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const [manualZipCode, setManualZipCode] = useState("");
  const [isSearchingCep, setIsSearchingCep] = useState(false);

  const handleSelectAddress = (address: CustomerAddress) => {
    const fullAddress = [
      address.street,
      address.number && `nº ${address.number}`,
      address.complement,
      address.neighborhood,
      `${address.city}/${address.state}`,
    ]
      .filter(Boolean)
      .join(", ");

    onAddressSelect({
      zip_code: address.zip_code,
      full_address: fullAddress,
    });
    setIsExpanded(false);
  };

  const handleUseLocation = async () => {
    setIsLocating(true);
    try {
      const position = await getCurrentPosition();
      const { latitude, longitude } = position.coords;
      const geocodeResult = await reverseGeocode(latitude, longitude);
      
      if (geocodeResult.error) {
        toast.error(geocodeResult.error);
        return;
      }
      
      const fullAddress = [
        geocodeResult.street,
        geocodeResult.neighborhood,
        geocodeResult.city && geocodeResult.state && `${geocodeResult.city}/${geocodeResult.state}`,
      ]
        .filter(Boolean)
        .join(", ");

      onAddressSelect({
        zip_code: geocodeResult.postalCode || "",
        full_address: fullAddress || `${geocodeResult.city}/${geocodeResult.state}`,
      });
      
      toast.success("Localização detectada!");
      setIsExpanded(false);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Erro ao obter localização";
      toast.error(message);
    } finally {
      setIsLocating(false);
    }
  };

  const handleManualCepSearch = async () => {
    const digitsOnly = manualZipCode.replace(/\D/g, "");
    if (digitsOnly.length !== 8) {
      toast.error("CEP inválido");
      return;
    }

    setIsSearchingCep(true);
    try {
      const cityData = await getCityFromZipCode(digitsOnly);
      if (!cityData) {
        toast.error("CEP não encontrado");
        return;
      }

      const fullAddress = [
        cityData.street,
        cityData.neighborhood,
        `${cityData.city}/${cityData.state}`,
      ]
        .filter(Boolean)
        .join(", ");

      onAddressSelect({
        zip_code: digitsOnly,
        full_address: fullAddress,
      });
      
      toast.success("Endereço encontrado!");
      setIsExpanded(false);
      setManualZipCode("");
    } catch {
      toast.error("Erro ao buscar CEP");
    } finally {
      setIsSearchingCep(false);
    }
  };

  const handleAddressFormSubmit = (data: AddressFormData) => {
    if (editingAddress) {
      updateAddress({ id: editingAddress.id, ...data }, {
        onSuccess: () => {
          setIsFormOpen(false);
          setEditingAddress(null);
        },
      });
    } else {
      addAddress(data, {
        onSuccess: () => {
          setIsFormOpen(false);
        },
      });
    }
  };

  const handleEditAddress = (address: CustomerAddress) => {
    setEditingAddress(address);
    setIsFormOpen(true);
  };

  // If user has no addresses saved, show simple inputs
  if (!isAuthenticated || addresses.length === 0) {
    return (
      <div className="space-y-3">
        {/* Geolocation Button */}
        <Button
          type="button"
          variant="outline"
          onClick={handleUseLocation}
          disabled={isLocating}
          className="w-full justify-start"
        >
          {isLocating ? (
            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
          ) : (
            <Navigation className="h-4 w-4 mr-2" />
          )}
          {isLocating ? "Detectando..." : "Usar minha localização"}
        </Button>
        
        {/* Manual CEP Input */}
        <div className="flex gap-2">
          <div className="flex-1">
            <Input
              placeholder="Digite o CEP"
              value={manualZipCode}
              onChange={(e) => setManualZipCode(formatZipCode(e.target.value))}
              maxLength={9}
            />
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={handleManualCepSearch}
            disabled={isSearchingCep || manualZipCode.replace(/\D/g, "").length !== 8}
          >
            {isSearchingCep ? <Loader2 className="h-4 w-4 animate-spin" /> : "Buscar"}
          </Button>
        </div>
      </div>
    );
  }

  // User has saved addresses
  return (
    <>
      <Collapsible open={isExpanded} onOpenChange={setIsExpanded}>
        <CollapsibleTrigger asChild>
          <button
            type="button"
            className="w-full flex items-center justify-between p-3 rounded-lg border bg-background hover:bg-muted/50 transition-colors text-left"
          >
            <div className="flex items-center gap-3 min-w-0">
              <MapPin className="h-5 w-5 text-primary shrink-0" />
              <div className="min-w-0">
                {selectedAddress ? (
                  <>
                    <p className="font-medium text-sm truncate">{selectedAddress}</p>
                    <p className="text-xs text-muted-foreground">CEP: {formatZipCode(selectedZipCode || "")}</p>
                  </>
                ) : (
                  <p className="text-sm text-muted-foreground">Selecionar endereço de entrega</p>
                )}
              </div>
            </div>
            <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform ${isExpanded ? "rotate-180" : ""}`} />
          </button>
        </CollapsibleTrigger>

        <CollapsibleContent className="space-y-3 pt-3">
          {/* Saved Addresses */}
          <div className="space-y-2">
            <Label className="text-xs text-muted-foreground uppercase tracking-wide">Endereços Salvos</Label>
            {addresses.map((address) => (
              <div key={address.id} className="relative group">
                <button
                  type="button"
                  onClick={() => handleSelectAddress(address)}
                  className="w-full text-left"
                >
                  <AddressCard address={address} compact showActions={false} />
                </button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="absolute top-2 right-2 h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleEditAddress(address);
                  }}
                >
                  <Pencil className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>

          {/* Add New Address */}
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setEditingAddress(null);
              setIsFormOpen(true);
            }}
            className="w-full"
          >
            <Plus className="h-4 w-4 mr-2" />
            Adicionar novo endereço
          </Button>

          {/* Geolocation */}
          <Button
            type="button"
            variant="ghost"
            onClick={handleUseLocation}
            disabled={isLocating}
            className="w-full justify-start text-muted-foreground"
          >
            {isLocating ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Navigation className="h-4 w-4 mr-2" />
            )}
            {isLocating ? "Detectando localização..." : "Usar minha localização atual"}
          </Button>
        </CollapsibleContent>
      </Collapsible>

      {/* Address Form Dialog */}
      <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
        <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingAddress ? "Editar Endereço" : "Novo Endereço"}
            </DialogTitle>
            <DialogDescription className="sr-only">
              Formulário para adicionar ou editar endereço de entrega
            </DialogDescription>
          </DialogHeader>
          <AddressForm
            onSubmit={handleAddressFormSubmit}
            onCancel={() => {
              setIsFormOpen(false);
              setEditingAddress(null);
            }}
            initialData={editingAddress}
            isLoading={isAdding || isUpdating}
          />
        </DialogContent>
      </Dialog>
    </>
  );
};
