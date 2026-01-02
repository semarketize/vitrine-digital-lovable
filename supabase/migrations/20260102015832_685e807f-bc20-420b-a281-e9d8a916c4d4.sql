-- Add contact form configuration column to marketplace_business_profiles
ALTER TABLE marketplace_business_profiles 
ADD COLUMN IF NOT EXISTS contact_form_config JSONB DEFAULT '{
  "title": "Solicitar Orçamento",
  "success_message": "Mensagem enviada com sucesso!",
  "fields": {
    "customer_name": {
      "enabled": true,
      "required": true,
      "label": "Seu Nome",
      "placeholder": "Como podemos te chamar?"
    },
    "customer_phone": {
      "enabled": true,
      "required": false,
      "label": "WhatsApp / Telefone",
      "placeholder": "(00) 00000-0000"
    },
    "customer_email": {
      "enabled": true,
      "required": false,
      "label": "E-mail",
      "placeholder": "seu@email.com"
    },
    "message": {
      "enabled": true,
      "required": true,
      "label": "Mensagem",
      "placeholder": "Descreva o que você precisa, dúvidas ou solicite um orçamento..."
    }
  },
  "require_contact_method": true
}'::jsonb;

-- Add custom_fields column to marketplace_contact_requests for future extensibility
ALTER TABLE marketplace_contact_requests 
ADD COLUMN IF NOT EXISTS custom_fields JSONB DEFAULT '{}'::jsonb;