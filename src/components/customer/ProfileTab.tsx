import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useCustomerAuth } from "@/hooks/useCustomerAuth";
import { useQueryClient } from "@tanstack/react-query";
import { formatZipCode } from "@/lib/shipping";
import { setZipCodeCookie } from "@/lib/cookies";
import { MapPin } from "lucide-react";

export const ProfileTab = () => {
  const { customer } = useCustomerAuth();
  const queryClient = useQueryClient();
  const [isLoading, setIsLoading] = useState(false);
  const [name, setName] = useState(customer?.name || "");
  const [email, setEmail] = useState(customer?.email || "");
  const [phone, setPhone] = useState(customer?.phone || "");
  const [zipCode, setZipCode] = useState("");

  // Load zip_code from customer data
  useEffect(() => {
    const loadZipCode = async () => {
      if (!customer?.id) return;
      
      const { data } = await supabase
        .from("customers")
        .select("zip_code")
        .eq("id", customer.id)
        .single();
      
      if (data?.zip_code) {
        setZipCode(formatZipCode(data.zip_code));
      }
    };
    
    loadZipCode();
  }, [customer?.id]);

  const handleZipCodeChange = (value: string) => {
    const formatted = formatZipCode(value);
    setZipCode(formatted);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customer) return;

    setIsLoading(true);
    try {
      // Clean zip code (remove formatting)
      const cleanZipCode = zipCode.replace(/\D/g, "");
      
      const { error } = await supabase
        .from("customers")
        .update({ 
          name, 
          email, 
          phone,
          zip_code: cleanZipCode || null,
        })
        .eq("id", customer.id);

      if (error) throw error;

      // Also update cookie to keep in sync
      if (cleanZipCode) {
        setZipCodeCookie(cleanZipCode);
      }

      await queryClient.invalidateQueries({ queryKey: ["customer"] });
      toast.success("Perfil atualizado com sucesso!");
    } catch (error: any) {
      toast.error("Erro ao atualizar perfil: " + error.message);
    } finally {
      setIsLoading(false);
    }
  };

  if (!customer) {
    return <div>Carregando...</div>;
  }

  return (
    <Card className="p-6">
      <h2 className="text-2xl font-bold mb-6">Meu Perfil</h2>

      <form onSubmit={handleSave} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="name">Nome Completo</Label>
          <Input
            id="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="João Silva"
            required
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="seu@email.com"
            required
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="phone">Telefone</Label>
          <Input
            id="phone"
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="(11) 99999-9999"
            required
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="zipCode" className="flex items-center gap-2">
            <MapPin className="h-4 w-4" />
            CEP Padrão
          </Label>
          <Input
            id="zipCode"
            type="text"
            value={zipCode}
            onChange={(e) => handleZipCodeChange(e.target.value)}
            placeholder="00000-000"
            maxLength={9}
          />
          <p className="text-xs text-muted-foreground">
            Este CEP será usado para pré-preencher automaticamente sua localização no marketplace.
          </p>
        </div>

        <Button type="submit" disabled={isLoading}>
          {isLoading ? "Salvando..." : "Salvar Alterações"}
        </Button>
      </form>
    </Card>
  );
};
