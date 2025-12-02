import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Loader2, MapPin, Navigation } from "lucide-react";
import { getCityFromZipCode, formatZipCode } from "@/lib/shipping";
import { getCurrentPosition, reverseGeocode } from "@/lib/geolocation";
import { toast } from "sonner";
import type { AddressFormData, CustomerAddress } from "@/hooks/useCustomerAddresses";

interface AddressFormProps {
  onSubmit: (data: AddressFormData) => void;
  onCancel: () => void;
  initialData?: CustomerAddress | null;
  isLoading?: boolean;
}

const LABEL_OPTIONS = ["Casa", "Trabalho", "Outro"];

export const AddressForm = ({
  onSubmit,
  onCancel,
  initialData,
  isLoading,
}: AddressFormProps) => {
  const [label, setLabel] = useState(initialData?.label || "Casa");
  const [zipCode, setZipCode] = useState(initialData?.zip_code ? formatZipCode(initialData.zip_code) : "");
  const [street, setStreet] = useState(initialData?.street || "");
  const [number, setNumber] = useState(initialData?.number || "");
  const [complement, setComplement] = useState(initialData?.complement || "");
  const [neighborhood, setNeighborhood] = useState(initialData?.neighborhood || "");
  const [city, setCity] = useState(initialData?.city || "");
  const [state, setState] = useState(initialData?.state || "");
  const [isDefault, setIsDefault] = useState(initialData?.is_default || false);
  
  const [isSearchingCep, setIsSearchingCep] = useState(false);
  const [isLocating, setIsLocating] = useState(false);

  const handleZipCodeChange = async (value: string) => {
    const formatted = formatZipCode(value);
    setZipCode(formatted);
    
    const digitsOnly = value.replace(/\D/g, "");
    if (digitsOnly.length === 8) {
      setIsSearchingCep(true);
      try {
        const data = await getCityFromZipCode(digitsOnly);
        if (data) {
          setStreet(data.street);
          setNeighborhood(data.neighborhood);
          setCity(data.city);
          setState(data.state);
          toast.success("Endereço encontrado!");
        } else {
          toast.error("CEP não encontrado");
        }
      } catch {
        toast.error("Erro ao buscar CEP");
      } finally {
        setIsSearchingCep(false);
      }
    }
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
      
      if (geocodeResult.street) setStreet(geocodeResult.street);
      if (geocodeResult.neighborhood) setNeighborhood(geocodeResult.neighborhood);
      if (geocodeResult.city) setCity(geocodeResult.city);
      if (geocodeResult.state) setState(geocodeResult.state);
      if (geocodeResult.postalCode) setZipCode(formatZipCode(geocodeResult.postalCode));
      
      toast.success("Localização detectada!");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Erro ao obter localização";
      toast.error(message);
    } finally {
      setIsLocating(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!zipCode || !street || !neighborhood || !city || !state) {
      toast.error("Preencha todos os campos obrigatórios");
      return;
    }
    
    onSubmit({
      label,
      zip_code: zipCode.replace(/\D/g, ""),
      street,
      number: number || undefined,
      complement: complement || undefined,
      neighborhood,
      city,
      state,
      is_default: isDefault,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Label Selection */}
      <div className="space-y-2">
        <Label>Identificação</Label>
        <div className="flex gap-2 flex-wrap">
          {LABEL_OPTIONS.map((opt) => (
            <Button
              key={opt}
              type="button"
              variant={label === opt ? "default" : "outline"}
              size="sm"
              onClick={() => setLabel(opt)}
            >
              {opt}
            </Button>
          ))}
        </div>
      </div>

      {/* Geolocation Button */}
      <Button
        type="button"
        variant="outline"
        onClick={handleUseLocation}
        disabled={isLocating}
        className="w-full"
      >
        {isLocating ? (
          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
        ) : (
          <Navigation className="h-4 w-4 mr-2" />
        )}
        {isLocating ? "Detectando localização..." : "Usar minha localização atual"}
      </Button>

      {/* CEP */}
      <div className="space-y-2">
        <Label htmlFor="zipCode">CEP *</Label>
        <div className="relative">
          <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            id="zipCode"
            value={zipCode}
            onChange={(e) => handleZipCodeChange(e.target.value)}
            placeholder="00000-000"
            maxLength={9}
            className="pl-10"
            required
          />
          {isSearchingCep && (
            <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin text-primary" />
          )}
        </div>
      </div>

      {/* Street */}
      <div className="space-y-2">
        <Label htmlFor="street">Rua/Logradouro *</Label>
        <Input
          id="street"
          value={street}
          onChange={(e) => setStreet(e.target.value)}
          placeholder="Rua, Avenida, etc."
          required
        />
      </div>

      {/* Number and Complement */}
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="number">Número</Label>
          <Input
            id="number"
            value={number}
            onChange={(e) => setNumber(e.target.value)}
            placeholder="123"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="complement">Complemento</Label>
          <Input
            id="complement"
            value={complement}
            onChange={(e) => setComplement(e.target.value)}
            placeholder="Apto, Sala, etc."
          />
        </div>
      </div>

      {/* Neighborhood */}
      <div className="space-y-2">
        <Label htmlFor="neighborhood">Bairro *</Label>
        <Input
          id="neighborhood"
          value={neighborhood}
          onChange={(e) => setNeighborhood(e.target.value)}
          placeholder="Centro"
          required
        />
      </div>

      {/* City and State */}
      <div className="grid grid-cols-3 gap-4">
        <div className="col-span-2 space-y-2">
          <Label htmlFor="city">Cidade *</Label>
          <Input
            id="city"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="São Paulo"
            required
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="state">Estado *</Label>
          <Input
            id="state"
            value={state}
            onChange={(e) => setState(e.target.value)}
            placeholder="SP"
            maxLength={2}
            required
          />
        </div>
      </div>

      {/* Default Checkbox */}
      <div className="flex items-center space-x-2">
        <Checkbox
          id="isDefault"
          checked={isDefault}
          onCheckedChange={(checked) => setIsDefault(checked === true)}
        />
        <Label htmlFor="isDefault" className="text-sm font-normal cursor-pointer">
          Definir como endereço padrão
        </Label>
      </div>

      {/* Actions */}
      <div className="flex gap-3 pt-2">
        <Button type="button" variant="outline" onClick={onCancel} className="flex-1">
          Cancelar
        </Button>
        <Button type="submit" disabled={isLoading} className="flex-1">
          {isLoading ? (
            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
          ) : null}
          {initialData ? "Salvar" : "Adicionar"}
        </Button>
      </div>
    </form>
  );
};
