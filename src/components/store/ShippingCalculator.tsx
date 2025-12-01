import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, MapPin } from "lucide-react";
import { calculateShipping, formatZipCode, ShippingResult } from "@/lib/shipping";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface ShippingCalculatorProps {
  storeId: string;
  subtotal: number;
  onShippingCalculated: (result: ShippingResult) => void;
}

export function ShippingCalculator({ storeId, subtotal, onShippingCalculated }: ShippingCalculatorProps) {
  const [zipCode, setZipCode] = useState(() => localStorage.getItem('lastZipCode') || '');
  const [isCalculating, setIsCalculating] = useState(false);
  const [result, setResult] = useState<ShippingResult | null>(null);

  const handleCalculate = async () => {
    setIsCalculating(true);
    
    try {
      const shippingResult = await calculateShipping(storeId, zipCode, subtotal);
      setResult(shippingResult);
      
      if (shippingResult.success) {
        localStorage.setItem('lastZipCode', zipCode);
        onShippingCalculated(shippingResult);
      }
    } catch (error) {
      console.error('Error calculating shipping:', error);
    } finally {
      setIsCalculating(false);
    }
  };

  const handleZipCodeChange = (value: string) => {
    const formatted = formatZipCode(value);
    setZipCode(formatted);
    setResult(null);
  };

  return (
    <div className="space-y-3">
      <div>
        <Label htmlFor="zipcode">CEP para entrega</Label>
        <div className="flex gap-2 mt-1">
          <div className="relative flex-1">
            <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              id="zipcode"
              placeholder="00000-000"
              value={zipCode}
              onChange={(e) => handleZipCodeChange(e.target.value)}
              maxLength={9}
              className="pl-9"
            />
          </div>
          <Button
            onClick={handleCalculate}
            disabled={isCalculating || zipCode.replace(/\D/g, '').length !== 8}
          >
            {isCalculating ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Calculando...
              </>
            ) : (
              'Calcular'
            )}
          </Button>
        </div>
      </div>

      {result && (
        <Alert variant={result.success ? 'default' : 'destructive'}>
          <AlertDescription>
            {result.message}
            {result.success && !result.freeShipping && (
              <span className="block mt-1 font-semibold">
                Frete: R$ {result.fee.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            )}
          </AlertDescription>
        </Alert>
      )}
    </div>
  );
}
