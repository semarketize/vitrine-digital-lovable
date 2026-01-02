import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { MessageSquare, ChevronDown, Plus, Trash2, GripVertical, X } from "lucide-react";
import { useState } from "react";
import type { ContactFormConfig, ContactFormFieldConfig, CustomField } from "@/hooks/useMarketplaceProfile";

export type { ContactFormConfig, ContactFormFieldConfig, CustomField };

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
  custom_fields: [],
};

const FIELD_TYPE_LABELS: Record<CustomField['type'], string> = {
  text: 'Texto curto',
  textarea: 'Texto longo',
  select: 'Lista de opções',
  radio: 'Escolha única',
  checkbox: 'Múltipla escolha',
};

export function getDefaultContactFormConfig(): ContactFormConfig {
  return DEFAULT_CONFIG;
}

export function ContactFormConfigSection({ config, onChange }: ContactFormConfigSectionProps) {
  const [openFields, setOpenFields] = useState<Record<string, boolean>>({});
  const [customFieldDialog, setCustomFieldDialog] = useState<{ open: boolean; editingField?: CustomField }>({ open: false });
  const [newOption, setNewOption] = useState("");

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

  // Custom fields management
  const customFields = config.custom_fields || [];
  
  const addCustomField = (field: Omit<CustomField, 'id' | 'order'>) => {
    const newField: CustomField = {
      ...field,
      id: crypto.randomUUID(),
      order: customFields.length,
    };
    onChange({
      ...config,
      custom_fields: [...customFields, newField],
    });
  };

  const updateCustomField = (id: string, updates: Partial<CustomField>) => {
    onChange({
      ...config,
      custom_fields: customFields.map(f => f.id === id ? { ...f, ...updates } : f),
    });
  };

  const deleteCustomField = (id: string) => {
    onChange({
      ...config,
      custom_fields: customFields.filter(f => f.id !== id).map((f, i) => ({ ...f, order: i })),
    });
  };

  const handleSaveCustomField = (field: Omit<CustomField, 'id' | 'order'>) => {
    if (customFieldDialog.editingField) {
      updateCustomField(customFieldDialog.editingField.id, field);
    } else {
      addCustomField(field);
    }
    setCustomFieldDialog({ open: false });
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

        {/* Custom Fields Section */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <Label className="text-sm font-medium">Campos Personalizados</Label>
              <p className="text-xs text-muted-foreground">
                Adicione perguntas específicas para seu negócio (máx. 10)
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCustomFieldDialog({ open: true })}
              disabled={customFields.length >= 10}
            >
              <Plus className="w-4 h-4 mr-1" />
              Adicionar
            </Button>
          </div>

          {customFields.length > 0 && (
            <div className="space-y-2">
              {customFields.map((field) => (
                <div
                  key={field.id}
                  className="flex items-center justify-between p-3 border rounded-lg bg-muted/30"
                >
                  <div className="flex items-center gap-3">
                    <GripVertical className="w-4 h-4 text-muted-foreground" />
                    <div>
                      <p className="font-medium text-sm">{field.label}</p>
                      <p className="text-xs text-muted-foreground">
                        {FIELD_TYPE_LABELS[field.type]} • {field.required ? 'Obrigatório' : 'Opcional'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setCustomFieldDialog({ open: true, editingField: field })}
                    >
                      Editar
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="text-destructive hover:text-destructive"
                      onClick={() => deleteCustomField(field.id)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {customFields.length === 0 && (
            <p className="text-sm text-muted-foreground text-center py-4 border rounded-lg border-dashed">
              Nenhum campo personalizado adicionado
            </p>
          )}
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

      {/* Custom Field Dialog */}
      <CustomFieldDialog
        open={customFieldDialog.open}
        onOpenChange={(open) => setCustomFieldDialog({ open })}
        editingField={customFieldDialog.editingField}
        onSave={handleSaveCustomField}
      />
    </Card>
  );
}

// Custom Field Dialog Component
interface CustomFieldDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingField?: CustomField;
  onSave: (field: Omit<CustomField, 'id' | 'order'>) => void;
}

function CustomFieldDialog({ open, onOpenChange, editingField, onSave }: CustomFieldDialogProps) {
  const [label, setLabel] = useState(editingField?.label || "");
  const [placeholder, setPlaceholder] = useState(editingField?.placeholder || "");
  const [type, setType] = useState<CustomField['type']>(editingField?.type || "text");
  const [required, setRequired] = useState(editingField?.required || false);
  const [options, setOptions] = useState<string[]>(editingField?.options || []);
  const [newOption, setNewOption] = useState("");

  // Reset form when dialog opens/closes or editing field changes
  useState(() => {
    if (open) {
      setLabel(editingField?.label || "");
      setPlaceholder(editingField?.placeholder || "");
      setType(editingField?.type || "text");
      setRequired(editingField?.required || false);
      setOptions(editingField?.options || []);
    }
  });

  const needsOptions = type === 'select' || type === 'radio' || type === 'checkbox';

  const addOption = () => {
    if (newOption.trim() && options.length < 20) {
      setOptions([...options, newOption.trim()]);
      setNewOption("");
    }
  };

  const removeOption = (index: number) => {
    setOptions(options.filter((_, i) => i !== index));
  };

  const handleSave = () => {
    if (!label.trim()) return;
    if (needsOptions && options.length === 0) return;

    onSave({
      label: label.trim(),
      placeholder: placeholder.trim(),
      type,
      required,
      options: needsOptions ? options : [],
    });

    // Reset form
    setLabel("");
    setPlaceholder("");
    setType("text");
    setRequired(false);
    setOptions([]);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>
            {editingField ? "Editar Campo" : "Novo Campo Personalizado"}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label>Nome do Campo *</Label>
            <Input
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="Ex: Tipo de Serviço"
            />
          </div>

          <div className="space-y-2">
            <Label>Tipo de Campo</Label>
            <Select value={type} onValueChange={(v) => setType(v as CustomField['type'])}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="text">Texto curto</SelectItem>
                <SelectItem value="textarea">Texto longo</SelectItem>
                <SelectItem value="select">Lista de opções (dropdown)</SelectItem>
                <SelectItem value="radio">Escolha única (botões)</SelectItem>
                <SelectItem value="checkbox">Múltipla escolha</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {!needsOptions && (
            <div className="space-y-2">
              <Label>Placeholder</Label>
              <Input
                value={placeholder}
                onChange={(e) => setPlaceholder(e.target.value)}
                placeholder="Ex: Digite aqui..."
              />
            </div>
          )}

          {needsOptions && (
            <div className="space-y-2">
              <Label>Opções (máx. 20)</Label>
              <div className="flex gap-2">
                <Input
                  value={newOption}
                  onChange={(e) => setNewOption(e.target.value)}
                  placeholder="Digite uma opção"
                  onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addOption())}
                />
                <Button type="button" variant="outline" onClick={addOption} disabled={options.length >= 20}>
                  <Plus className="w-4 h-4" />
                </Button>
              </div>
              {options.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-2">
                  {options.map((opt, i) => (
                    <span
                      key={i}
                      className="inline-flex items-center gap-1 px-2 py-1 text-sm bg-muted rounded-md"
                    >
                      {opt}
                      <button
                        type="button"
                        onClick={() => removeOption(i)}
                        className="text-muted-foreground hover:text-foreground"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="flex items-center justify-between">
            <Label>Campo obrigatório</Label>
            <Switch checked={required} onCheckedChange={setRequired} />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button 
            onClick={handleSave}
            disabled={!label.trim() || (needsOptions && options.length === 0)}
          >
            {editingField ? "Salvar" : "Adicionar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
