import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { MessageSquare, ChevronDown, Settings2 } from "lucide-react";
import { useState } from "react";

export interface ContactFormFieldConfig {
  enabled: boolean;
  required: boolean;
  label: string;
  placeholder: string;
}

export interface ContactFormConfig {
  title: string;
  success_message: string;
  fields: {
    customer_name: ContactFormFieldConfig;
    customer_phone: ContactFormFieldConfig;
    customer_email: ContactFormFieldConfig;
    message: ContactFormFieldConfig;
  };
  require_contact_method: boolean;
}

interface ContactFormConfigSectionProps {
  config: ContactFormConfig;
  onChange: (config: ContactFormConfig) => void;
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

export function getDefaultContactFormConfig(): ContactFormConfig {
  return DEFAULT_CONFIG;
}

export function ContactFormConfigSection({ config, onChange }: ContactFormConfigSectionProps) {
  const [openFields, setOpenFields] = useState<Record<string, boolean>>({});

  const updateField = (
    fieldKey: keyof ContactFormConfig["fields"],
    property: keyof ContactFormFieldConfig,
    value: boolean | string
  ) => {
    onChange({
      ...config,
      fields: {
        ...config.fields,
        [fieldKey]: {
          ...config.fields[fieldKey],
          [property]: value,
        },
      },
    });
  };

  const toggleFieldOpen = (fieldKey: string) => {
    setOpenFields((prev) => ({ ...prev, [fieldKey]: !prev[fieldKey] }));
  };

  const fieldLabels = {
    customer_name: { icon: "📝", label: "Nome do Cliente" },
    customer_phone: { icon: "📱", label: "Telefone/WhatsApp" },
    customer_email: { icon: "✉️", label: "E-mail" },
    message: { icon: "💬", label: "Mensagem" },
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg flex items-center gap-2">
          <MessageSquare className="w-5 h-5" />
          Configurações do Formulário de Contato
        </CardTitle>
        <CardDescription>
          Personalize quais campos aparecem no formulário de solicitação de orçamento
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Título do formulário */}
        <div className="space-y-2">
          <Label htmlFor="form-title">Título do Formulário</Label>
          <Input
            id="form-title"
            value={config.title}
            onChange={(e) => onChange({ ...config, title: e.target.value })}
            placeholder="Solicitar Orçamento"
          />
        </div>

        <Separator />

        {/* Configuração de cada campo */}
        <div className="space-y-3">
          <Label className="text-sm font-medium text-muted-foreground">Campos do Formulário</Label>

          {(Object.keys(config.fields) as Array<keyof typeof config.fields>).map((fieldKey) => {
            const field = config.fields[fieldKey];
            const fieldInfo = fieldLabels[fieldKey];
            const isOpen = openFields[fieldKey] || false;

            return (
              <Collapsible key={fieldKey} open={isOpen} onOpenChange={() => toggleFieldOpen(fieldKey)}>
                <div className="border rounded-lg">
                  <CollapsibleTrigger className="w-full">
                    <div className="flex items-center justify-between p-3 hover:bg-muted/50 transition-colors">
                      <div className="flex items-center gap-3">
                        <span className="text-lg">{fieldInfo.icon}</span>
                        <div className="text-left">
                          <p className="font-medium text-sm">{fieldInfo.label}</p>
                          <p className="text-xs text-muted-foreground">
                            {field.enabled ? (field.required ? "Obrigatório" : "Opcional") : "Desativado"}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <Switch
                          checked={field.enabled}
                          onCheckedChange={(checked) => updateField(fieldKey, "enabled", checked)}
                          onClick={(e) => e.stopPropagation()}
                        />
                        <ChevronDown
                          className={`h-4 w-4 text-muted-foreground transition-transform ${
                            isOpen ? "rotate-180" : ""
                          }`}
                        />
                      </div>
                    </div>
                  </CollapsibleTrigger>

                  <CollapsibleContent>
                    <div className="px-3 pb-3 pt-1 space-y-3 border-t bg-muted/30">
                      <div className="flex items-center justify-between">
                        <Label htmlFor={`${fieldKey}-required`} className="text-sm">
                          Campo obrigatório
                        </Label>
                        <Switch
                          id={`${fieldKey}-required`}
                          checked={field.required}
                          onCheckedChange={(checked) => updateField(fieldKey, "required", checked)}
                          disabled={!field.enabled}
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor={`${fieldKey}-label`} className="text-sm">
                          Label personalizado
                        </Label>
                        <Input
                          id={`${fieldKey}-label`}
                          value={field.label}
                          onChange={(e) => updateField(fieldKey, "label", e.target.value)}
                          placeholder={fieldLabels[fieldKey].label}
                          disabled={!field.enabled}
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor={`${fieldKey}-placeholder`} className="text-sm">
                          Placeholder
                        </Label>
                        <Input
                          id={`${fieldKey}-placeholder`}
                          value={field.placeholder}
                          onChange={(e) => updateField(fieldKey, "placeholder", e.target.value)}
                          disabled={!field.enabled}
                        />
                      </div>
                    </div>
                  </CollapsibleContent>
                </div>
              </Collapsible>
            );
          })}
        </div>

        <Separator />

        {/* Opção de exigir pelo menos um método de contato */}
        <div className="flex items-center justify-between">
          <div>
            <Label className="text-sm">Exigir pelo menos telefone ou e-mail</Label>
            <p className="text-xs text-muted-foreground">
              O cliente deve preencher pelo menos um dos dois para enviar
            </p>
          </div>
          <Switch
            checked={config.require_contact_method}
            onCheckedChange={(checked) => onChange({ ...config, require_contact_method: checked })}
          />
        </div>

        <Separator />

        {/* Mensagem de sucesso */}
        <div className="space-y-2">
          <Label htmlFor="success-message">Mensagem de Sucesso</Label>
          <Input
            id="success-message"
            value={config.success_message}
            onChange={(e) => onChange({ ...config, success_message: e.target.value })}
            placeholder="Mensagem enviada com sucesso!"
          />
          <p className="text-xs text-muted-foreground">
            Exibida após o cliente enviar o formulário
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
