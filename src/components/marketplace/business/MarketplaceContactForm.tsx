import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { MessageSquare, Send, CheckCircle, Loader2 } from "lucide-react";
import { SectionHeader } from "../shared";

interface MarketplaceContactFormProps {
  storeId?: string;
  profileId?: string;
  storeName: string;
}

export function MarketplaceContactForm({ storeId, profileId, storeName }: MarketplaceContactFormProps) {
  const [formData, setFormData] = useState({
    customer_name: "",
    customer_phone: "",
    customer_email: "",
    message: "",
  });
  const [isSubmitted, setIsSubmitted] = useState(false);

  const submitMutation = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from("marketplace_contact_requests")
        .insert({
          store_id: storeId || null,
          profile_id: profileId || null,
          customer_name: formData.customer_name,
          customer_phone: formData.customer_phone || null,
          customer_email: formData.customer_email || null,
          message: formData.message,
        });

      if (error) throw error;
    },
    onSuccess: () => {
      setIsSubmitted(true);
      toast.success("Mensagem enviada com sucesso!");
    },
    onError: () => {
      toast.error("Erro ao enviar mensagem. Tente novamente.");
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.customer_name.trim()) {
      toast.error("Por favor, informe seu nome");
      return;
    }
    
    if (!formData.message.trim()) {
      toast.error("Por favor, escreva uma mensagem");
      return;
    }

    if (!formData.customer_phone && !formData.customer_email) {
      toast.error("Por favor, informe telefone ou e-mail para contato");
      return;
    }

    submitMutation.mutate();
  };

  if (isSubmitted) {
    return (
      <section className="space-y-4">
        <SectionHeader
          icon={MessageSquare}
          iconBgColor="from-emerald-100 to-teal-100 dark:from-emerald-900/30 dark:to-teal-900/30"
          iconColor="text-emerald-500"
          title="Solicitar Orçamento"
        />

        <Card className="border-emerald-200 bg-emerald-50/50 dark:bg-emerald-950/20">
          <CardContent className="p-6 text-center">
            <CheckCircle className="w-12 h-12 mx-auto mb-4 text-emerald-500" />
            <h3 className="font-semibold text-lg mb-2">Mensagem Enviada!</h3>
            <p className="text-muted-foreground">
              {storeName} receberá sua solicitação e entrará em contato em breve.
            </p>
            <Button 
              variant="outline" 
              className="mt-4"
              onClick={() => {
                setIsSubmitted(false);
                setFormData({ customer_name: "", customer_phone: "", customer_email: "", message: "" });
              }}
            >
              Enviar outra mensagem
            </Button>
          </CardContent>
        </Card>
      </section>
    );
  }

  return (
    <section className="space-y-4">
      <SectionHeader
        icon={MessageSquare}
        iconBgColor="from-emerald-100 to-teal-100 dark:from-emerald-900/30 dark:to-teal-900/30"
        iconColor="text-emerald-500"
        title="Solicitar Orçamento"
      />

      <Card>
        <CardContent className="p-4 sm:p-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="customer_name">Seu Nome *</Label>
              <Input
                id="customer_name"
                value={formData.customer_name}
                onChange={(e) => setFormData({ ...formData, customer_name: e.target.value })}
                placeholder="Como podemos te chamar?"
                required
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="customer_phone">WhatsApp / Telefone</Label>
                <Input
                  id="customer_phone"
                  type="tel"
                  value={formData.customer_phone}
                  onChange={(e) => setFormData({ ...formData, customer_phone: e.target.value })}
                  placeholder="(00) 00000-0000"
                />
              </div>
              <div>
                <Label htmlFor="customer_email">E-mail</Label>
                <Input
                  id="customer_email"
                  type="email"
                  value={formData.customer_email}
                  onChange={(e) => setFormData({ ...formData, customer_email: e.target.value })}
                  placeholder="seu@email.com"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="message">Mensagem *</Label>
              <Textarea
                id="message"
                value={formData.message}
                onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                placeholder="Descreva o que você precisa, dúvidas ou solicite um orçamento..."
                rows={4}
                required
              />
            </div>

            <Button 
              type="submit" 
              className="w-full" 
              disabled={submitMutation.isPending}
            >
              {submitMutation.isPending ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Enviando...
                </>
              ) : (
                <>
                  <Send className="w-4 h-4 mr-2" />
                  Enviar Mensagem
                </>
              )}
            </Button>

            <p className="text-xs text-muted-foreground text-center">
              Ao enviar, você concorda em compartilhar seus dados com {storeName}
            </p>
          </form>
        </CardContent>
      </Card>
    </section>
  );
}
