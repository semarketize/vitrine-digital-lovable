-- =============================================
-- FASE 1: Funcionalidades Solicitadas
-- =============================================

-- 1.1 Gestão de Usuários - Adicionar campos de suspensão
ALTER TABLE customers ADD COLUMN IF NOT EXISTS is_suspended boolean DEFAULT false;
ALTER TABLE customers ADD COLUMN IF NOT EXISTS suspended_at timestamptz;
ALTER TABLE customers ADD COLUMN IF NOT EXISTS suspended_reason text;
ALTER TABLE customers ADD COLUMN IF NOT EXISTS suspended_by uuid;

-- 1.2 Marketing - Toggle de período de vigência
ALTER TABLE marketing_banners ADD COLUMN IF NOT EXISTS has_date_range boolean DEFAULT false;
ALTER TABLE marketing_popups ADD COLUMN IF NOT EXISTS has_date_range boolean DEFAULT false;
ALTER TABLE marketing_notifications ADD COLUMN IF NOT EXISTS has_date_range boolean DEFAULT false;

-- 1.3 Visibilidade de Lojas no Marketplace
ALTER TABLE stores ADD COLUMN IF NOT EXISTS is_marketplace_visible boolean DEFAULT true;

-- =============================================
-- FASE 2: Logs de Auditoria
-- =============================================

-- Criar tabela de logs de auditoria
CREATE TABLE IF NOT EXISTS admin_audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_user_id uuid NOT NULL,
  action_type text NOT NULL,
  target_type text NOT NULL,
  target_id uuid,
  details jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now()
);

-- Habilitar RLS na tabela de logs
ALTER TABLE admin_audit_logs ENABLE ROW LEVEL SECURITY;

-- Apenas admins podem ver os logs
CREATE POLICY "Admins can view all audit logs"
ON admin_audit_logs
FOR SELECT
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role));

-- Apenas admins podem inserir logs
CREATE POLICY "Admins can insert audit logs"
ON admin_audit_logs
FOR INSERT
TO authenticated
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

-- Índices para performance
CREATE INDEX IF NOT EXISTS idx_audit_logs_admin_user ON admin_audit_logs(admin_user_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON admin_audit_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_action_type ON admin_audit_logs(action_type);
CREATE INDEX IF NOT EXISTS idx_audit_logs_target_type ON admin_audit_logs(target_type);

-- =============================================
-- Atualizar RLS de stores para visibilidade no marketplace
-- =============================================

-- Atualizar a view stores_public para incluir is_marketplace_visible
DROP VIEW IF EXISTS stores_public;
CREATE VIEW stores_public AS
SELECT 
  id,
  name,
  slug,
  logo_url,
  description,
  primary_color,
  secondary_color,
  city,
  state,
  business_segment,
  pickup_enabled,
  enable_gender_filter,
  minimum_order_enabled,
  minimum_order_value,
  free_shipping_threshold,
  default_shipping_fee,
  business_hours,
  is_blocked,
  is_marketplace_visible,
  created_at,
  updated_at
FROM stores
WHERE (is_blocked = false OR is_blocked IS NULL)
  AND (is_marketplace_visible = true OR is_marketplace_visible IS NULL);