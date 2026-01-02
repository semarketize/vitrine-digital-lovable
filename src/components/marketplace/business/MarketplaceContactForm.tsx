import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { MessageSquare, Send, CheckCircle, Loader2, MessageCircle } from "lucide-react";
import { SectionHeader } from "../shared";
import { AnimatedCheckmark } from "@/components/ui/animated-checkmark";
import { generateWhatsAppURL } from "@/lib/whatsapp";
import { trackMarketplaceEvent } from "@/lib/marketplaceAnalytics";
import type { ContactFormConfig, CustomField } from "@/hooks/useMarketplaceProfile";

interface MarketplaceContactFormProps {
  storeId?: string | null;
  profileId?: string;
  storeName: string;
  formConfig?: ContactFormConfig | null;
  whatsapp?: string | null;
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
  custom_fields: [],
};

export function MarketplaceContactForm({ 
  storeId, 
  profileId, 
  storeName, 
  formConfig,
  whatsapp,
}: MarketplaceContactFormProps) {
  const config = formConfig || DEFAULT_CONFIG;
  const customFields = config.custom_fields || [];
  
  const [formData, setFormData] = useState({
    customer_name: "",
    customer_phone: "",
    customer_email: "",
    message: "",
  });
  const [customFieldValues, setCustomFieldValues] = useState<Record<string, string | string[]>>({});
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [showWhatsAppPopup, setShowWhatsAppPopup] = useState(false);

  const submitMutation = useMutation({
    mutationFn: async () => {
      // Build custom_fields object for storage
      const customFieldsData: Record<string, { label: string; value: string | string[] }> = {};
      customFields.forEach(field => {
        const value = customFieldValues[field.id];
        if (value !== undefined && value !== '' && (Array.isArray(value) ? value.length > 0 : true)) {
          customFieldsData[field.id] = {
            label: field.label,
            value: value,
          };
        }
      });

      const { error } = await supabase
        .from("marketplace_contact_requests")
        .insert({
          store_id: storeId || null,
          profile_id: profileId || null,
          customer_name: formData.customer_name || null,
          customer_phone: formData.customer_phone || null,
          customer_email: formData.customer_email || null,
          message: formData.message || null,
          custom_fields: Object.keys(customFieldsData).length > 0 ? customFieldsData : null,
        });

      if (error) throw error;
    },
    onSuccess: () => {
      toast.success(config.success_message);
      if (whatsapp) {
        setShowWhatsAppPopup(true);
      } else {
        setIsSubmitted(true);
      }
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

    // Validate required custom fields
    for (const field of customFields) {
      if (field.required) {
        const value = customFieldValues[field.id];
        const isEmpty = !value || (Array.isArray(value) ? value.length === 0 : !value.trim());
        if (isEmpty) {
          toast.error(`Por favor, preencha: ${field.label}`);
          return;
        }
      }
    }

    submitMutation.mutate();
  };

  const resetForm = () => {
    setIsSubmitted(false);
    setFormData({ customer_name: "", customer_phone: "", customer_email: "", message: "" });
    setCustomFieldValues({});
  };

  const handleWhatsAppClick = () => {
    if (whatsapp && profileId) {
      trackMarketplaceEvent({
        storeId: profileId,
        eventType: 'link_click_whatsapp',
        eventData: { source: 'contact_form_popup' }
      });
    }
    
    const message = `Olá ${storeName}! Acabei de enviar uma mensagem pelo formulário do site. Gostaria de uma resposta mais rápida.`;
    const url = generateWhatsAppURL(whatsapp || '', message);
    window.open(url, '_blank');
    setShowWhatsAppPopup(false);
    setIsSubmitted(true);
  };

  const handleCloseWhatsAppPopup = () => {
    setShowWhatsAppPopup(false);
    setIsSubmitted(true);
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
              onClick={resetForm}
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
    <>
      {/* WhatsApp Recommendation Popup */}
      <Dialog open={showWhatsAppPopup} onOpenChange={setShowWhatsAppPopup}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader className="text-center pb-2">
            <div className="mx-auto mb-4">
              <AnimatedCheckmark size="lg" color="text-emerald-500" />
            </div>
            <DialogTitle className="text-xl text-center">Mensagem Enviada!</DialogTitle>
          </DialogHeader>
          
          <div className="text-center space-y-4">
            <p className="text-muted-foreground">
              Sua solicitação foi enviada para <strong>{storeName}</strong> com sucesso. Entraremos em contato em breve!
            </p>
            
            <div className="border-t pt-4">
              <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground mb-3">
                <span className="text-lg">💡</span>
                <span>Quer uma resposta mais rápida?</span>
              </div>
              
              <Button
                onClick={handleWhatsAppClick}
                className="w-full bg-[#25D366] hover:bg-[#20BD5A] text-white gap-2"
                size="lg"
              >
                <MessageCircle className="w-5 h-5" />
                <span>Falar pelo WhatsApp</span>
              </Button>
              
              <p className="text-xs text-muted-foreground mt-2">
                Geralmente respondemos em minutos
              </p>
            </div>
            
            <Button
              variant="ghost"
              onClick={handleCloseWhatsAppPopup}
              className="w-full text-muted-foreground"
            >
              Fechar
            </Button>
          </div>
        </DialogContent>
      </Dialog>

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

            {/* Custom Fields */}
            {customFields.map((field) => (
              <CustomFieldRenderer
                key={field.id}
                field={field}
                value={customFieldValues[field.id]}
                onChange={(value) => setCustomFieldValues(prev => ({ ...prev, [field.id]: value }))}
              />
            ))}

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
    </>
  );
}

// Custom Field Renderer Component
interface CustomFieldRendererProps {
  field: CustomField;
  value: string | string[] | undefined;
  onChange: (value: string | string[]) => void;
}

function CustomFieldRenderer({ field, value, onChange }: CustomFieldRendererProps) {
  const stringValue = typeof value === 'string' ? value : '';
  const arrayValue = Array.isArray(value) ? value : [];

  switch (field.type) {
    case 'text':
      return (
        <div>
          <Label htmlFor={field.id}>
            {field.label}
            {field.required && " *"}
          </Label>
          <Input
            id={field.id}
            value={stringValue}
            onChange={(e) => onChange(e.target.value)}
            placeholder={field.placeholder}
          />
        </div>
      );

    case 'textarea':
      return (
        <div>
          <Label htmlFor={field.id}>
            {field.label}
            {field.required && " *"}
          </Label>
          <Textarea
            id={field.id}
            value={stringValue}
            onChange={(e) => onChange(e.target.value)}
            placeholder={field.placeholder}
            rows={3}
          />
        </div>
      );

    case 'select':
      return (
        <div>
          <Label htmlFor={field.id}>
            {field.label}
            {field.required && " *"}
          </Label>
          <Select value={stringValue} onValueChange={onChange}>
            <SelectTrigger>
              <SelectValue placeholder={field.placeholder || "Selecione..."} />
            </SelectTrigger>
            <SelectContent>
              {field.options.map((option, i) => (
                <SelectItem key={i} value={option}>
                  {option}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      );

    case 'radio':
      return (
        <div className="space-y-2">
          <Label>
            {field.label}
            {field.required && " *"}
          </Label>
          <RadioGroup value={stringValue} onValueChange={onChange}>
            {field.options.map((option, i) => (
              <div key={i} className="flex items-center space-x-2">
                <RadioGroupItem value={option} id={`${field.id}-${i}`} />
                <Label htmlFor={`${field.id}-${i}`} className="font-normal cursor-pointer">
                  {option}
                </Label>
              </div>
            ))}
          </RadioGroup>
        </div>
      );

    case 'checkbox':
      return (
        <div className="space-y-2">
          <Label>
            {field.label}
            {field.required && " *"}
          </Label>
          <div className="space-y-2">
            {field.options.map((option, i) => (
              <div key={i} className="flex items-center space-x-2">
                <Checkbox
                  id={`${field.id}-${i}`}
                  checked={arrayValue.includes(option)}
                  onCheckedChange={(checked) => {
                    if (checked) {
                      onChange([...arrayValue, option]);
                    } else {
                      onChange(arrayValue.filter(v => v !== option));
                    }
                  }}
                />
                <Label htmlFor={`${field.id}-${i}`} className="font-normal cursor-pointer">
                  {option}
                </Label>
              </div>
            ))}
          </div>
        </div>
      );

    default:
      return null;
  }
}
