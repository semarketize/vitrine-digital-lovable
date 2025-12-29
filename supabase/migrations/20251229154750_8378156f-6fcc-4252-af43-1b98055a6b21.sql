-- =============================================
-- MIGRAÇÃO: Sistema de Planos por Usuário
-- =============================================

-- 1. Criar nova tabela user_subscriptions
CREATE TABLE public.user_subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE,
  plan_id uuid REFERENCES subscription_plans(id) NOT NULL,
  status text DEFAULT 'active',
  started_at timestamptz DEFAULT now(),
  trial_ends_at timestamptz,
  expires_at timestamptz,
  assigned_by uuid,
  custom_limits jsonb DEFAULT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- 2. Habilitar RLS
ALTER TABLE public.user_subscriptions ENABLE ROW LEVEL SECURITY;

-- 3. Criar políticas RLS
CREATE POLICY "Admins can manage all user subscriptions"
ON public.user_subscriptions
FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Users can view own subscription"
ON public.user_subscriptions
FOR SELECT
USING (auth.uid() = user_id);

-- 4. Migrar dados existentes de store_subscriptions para user_subscriptions
INSERT INTO public.user_subscriptions (user_id, plan_id, status, started_at, trial_ends_at, expires_at, assigned_by, custom_limits, created_at, updated_at)
SELECT DISTINCT ON (s.user_id)
  s.user_id,
  ss.plan_id,
  ss.status,
  ss.started_at,
  ss.trial_ends_at,
  ss.expires_at,
  ss.assigned_by,
  ss.custom_limits,
  ss.created_at,
  ss.updated_at
FROM store_subscriptions ss
JOIN stores s ON s.id = ss.store_id
ORDER BY s.user_id, ss.created_at DESC
ON CONFLICT (user_id) DO NOTHING;

-- 5. Atualizar subscription_history para usar user_id
ALTER TABLE public.subscription_history 
ADD COLUMN user_id uuid;

-- Migrar dados de histórico
UPDATE public.subscription_history sh
SET user_id = s.user_id
FROM stores s
WHERE sh.store_id = s.id;

-- 6. Criar novo trigger para atribuir plano padrão ao usuário
CREATE OR REPLACE FUNCTION public.assign_default_plan_to_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  default_plan_id uuid;
BEGIN
  -- Verificar se usuário já tem assinatura
  IF NOT EXISTS (SELECT 1 FROM user_subscriptions WHERE user_id = NEW.user_id) THEN
    SELECT id INTO default_plan_id 
    FROM subscription_plans 
    WHERE is_default = true AND is_active = true 
    LIMIT 1;
    
    IF default_plan_id IS NOT NULL THEN
      INSERT INTO user_subscriptions (user_id, plan_id, status, assigned_by)
      VALUES (NEW.user_id, default_plan_id, 'active', NEW.user_id);
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$;

-- 7. Criar trigger na tabela stores
DROP TRIGGER IF EXISTS on_store_created_assign_plan ON stores;
CREATE TRIGGER on_store_created_assign_user_plan
AFTER INSERT ON stores
FOR EACH ROW
EXECUTE FUNCTION assign_default_plan_to_user();

-- 8. Criar trigger para atualizar updated_at
CREATE TRIGGER update_user_subscriptions_updated_at
BEFORE UPDATE ON public.user_subscriptions
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

-- 9. Remover trigger antigo que atribuía plano à loja
DROP TRIGGER IF EXISTS on_store_created ON stores;
DROP FUNCTION IF EXISTS assign_default_plan_to_store();