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
import type { ContactFormConfig } from "@/hooks/useMarketplaceProfile";

interface MarketplaceContactFormProps {
  storeId?: string | null;
  profileId?: string;
  storeName: string;
  formConfig?: ContactFormConfig | null;
}

const DEFAULT_CONFIG: ContactFormConfig = {
  title: "Solicitar Orçamento",
  success_message: "Mensagem enviada com sucesso!",
  fields: {
    customer_name: {
      enabled: true,
      required: true,
      label: "Seu Nome",
      placeholder: "Como podemos te chamar?",
    },
    customer_phone: {
      enabled: true,
      required: false,
      label: "WhatsApp / Telefone",
      placeholder: "(00) 00000-0000",
    },
    customer_email: {
      enabled: true,
      required: false,
      label: "E-mail",
      placeholder: "seu@email.com",
    },
    message: {
      enabled: true,
      required: true,
      label: "Mensagem",
      placeholder: "Descreva o que você precisa, dúvidas ou solicite um orçamento...",
    },
  },
  require_contact_method: true,
};

export function MarketplaceContactForm({ 
  storeId, 
  profileId, 
  storeName, 
  formConfig 
}: MarketplaceContactFormProps) {
  const config = formConfig || DEFAULT_CONFIG;
  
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
          customer_name: formData.customer_name || null,
          customer_phone: formData.customer_phone || null,
          customer_email: formData.customer_email || null,
          message: formData.message || null,
        });

      if (error) throw error;
    },
    onSuccess: () => {
      setIsSubmitted(true);
      toast.success(config.success_message);
    },
    onError: () => {
      toast.error("Erro ao enviar mensagem. Tente novamente.");
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate required fields dynamically
    if (config.fields.customer_name.enabled && config.fields.customer_name.required) {
      if (!formData.customer_name.trim()) {
        toast.error(`Por favor, preencha: ${config.fields.customer_name.label}`);
        return;
      }
    }
    
    if (config.fields.message.enabled && config.fields.message.required) {
      if (!formData.message.trim()) {
        toast.error(`Por favor, preencha: ${config.fields.message.label}`);
        return;
      }
    }

    if (config.fields.customer_phone.enabled && config.fields.customer_phone.required) {
      if (!formData.customer_phone.trim()) {
        toast.error(`Por favor, preencha: ${config.fields.customer_phone.label}`);
        return;
      }
    }

    if (config.fields.customer_email.enabled && config.fields.customer_email.required) {
      if (!formData.customer_email.trim()) {
        toast.error(`Por favor, preencha: ${config.fields.customer_email.label}`);
        return;
      }
    }

    // Check if at least one contact method is provided when required
    if (config.require_contact_method) {
      const hasPhone = config.fields.customer_phone.enabled && formData.customer_phone.trim();
      const hasEmail = config.fields.customer_email.enabled && formData.customer_email.trim();
      
      if (!hasPhone && !hasEmail) {
        toast.error("Por favor, informe telefone ou e-mail para contato");
        return;
      }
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
          title={config.title}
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

  const { fields } = config;
  const showPhoneAndEmail = fields.customer_phone.enabled || fields.customer_email.enabled;
  const showBothContactFields = fields.customer_phone.enabled && fields.customer_email.enabled;

  return (
    <section className="space-y-4">
      <SectionHeader
        icon={MessageSquare}
        iconBgColor="from-emerald-100 to-teal-100 dark:from-emerald-900/30 dark:to-teal-900/30"
        iconColor="text-emerald-500"
        title={config.title}
      />

      <Card>
        <CardContent className="p-4 sm:p-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Nome */}
            {fields.customer_name.enabled && (
              <div>
                <Label htmlFor="customer_name">
                  {fields.customer_name.label}
                  {fields.customer_name.required && " *"}
                </Label>
                <Input
                  id="customer_name"
                  value={formData.customer_name}
                  onChange={(e) => setFormData({ ...formData, customer_name: e.target.value })}
                  placeholder={fields.customer_name.placeholder}
                  required={fields.customer_name.required}
                />
              </div>
            )}

            {/* Telefone e Email */}
            {showPhoneAndEmail && (
              <div className={showBothContactFields ? "grid gap-4 sm:grid-cols-2" : ""}>
                {fields.customer_phone.enabled && (
                  <div>
                    <Label htmlFor="customer_phone">
                      {fields.customer_phone.label}
                      {fields.customer_phone.required && " *"}
                    </Label>
                    <Input
                      id="customer_phone"
                      type="tel"
                      value={formData.customer_phone}
                      onChange={(e) => setFormData({ ...formData, customer_phone: e.target.value })}
                      placeholder={fields.customer_phone.placeholder}
                      required={fields.customer_phone.required}
                    />
                  </div>
                )}
                {fields.customer_email.enabled && (
                  <div>
                    <Label htmlFor="customer_email">
                      {fields.customer_email.label}
                      {fields.customer_email.required && " *"}
                    </Label>
                    <Input
                      id="customer_email"
                      type="email"
                      value={formData.customer_email}
                      onChange={(e) => setFormData({ ...formData, customer_email: e.target.value })}
                      placeholder={fields.customer_email.placeholder}
                      required={fields.customer_email.required}
                    />
                  </div>
                )}
              </div>
            )}

            {/* Mensagem */}
            {fields.message.enabled && (
              <div>
                <Label htmlFor="message">
                  {fields.message.label}
                  {fields.message.required && " *"}
                </Label>
                <Textarea
                  id="message"
                  value={formData.message}
                  onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                  placeholder={fields.message.placeholder}
                  rows={4}
                  required={fields.message.required}
                />
              </div>
            )}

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
