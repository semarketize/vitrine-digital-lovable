import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useCustomerAuth } from "@/hooks/useCustomerAuth";
import { useQueryClient } from "@tanstack/react-query";
import { AddressListManager } from "./AddressListManager";
import { ChangePasswordCard } from "@/components/shared/ChangePasswordCard";

export const ProfileTab = () => {
  const { customer } = useCustomerAuth();
  const queryClient = useQueryClient();
  const [isLoading, setIsLoading] = useState(false);
  const [name, setName] = useState(customer?.name || "");
  const [email, setEmail] = useState(customer?.email || "");
  const [phone, setPhone] = useState(customer?.phone || "");

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customer) return;

    setIsLoading(true);
    try {
      const { error } = await supabase
        .from("customers")
        .update({ name, email, phone })
        .eq("id", customer.id);

      if (error) throw error;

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
    <div className="space-y-4 sm:space-y-6">
      {/* Personal Info Card */}
      <Card className="p-4 sm:p-6">
        <h2 className="text-lg font-semibold mb-4">Dados Pessoais</h2>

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

          <Button type="submit" disabled={isLoading}>
            {isLoading ? "Salvando..." : "Salvar Alterações"}
          </Button>
        </form>
      </Card>

      {/* Change Password */}
      <ChangePasswordCard />

      {/* Address Management */}
      <AddressListManager />
    </div>
  );
};
