-- Tabela para armazenar tokens push de notificações
CREATE TABLE public.push_subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  store_id uuid REFERENCES public.stores(id) ON DELETE CASCADE,
  endpoint text NOT NULL,
  p256dh text NOT NULL,
  auth text NOT NULL,
  created_at timestamptz DEFAULT now(),
  UNIQUE(user_id, endpoint)
);

-- RLS para push_subscriptions
ALTER TABLE public.push_subscriptions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own subscriptions" ON public.push_subscriptions 
  FOR ALL USING (auth.uid() = user_id);

-- Tabela de logs de atividade para lojistas
CREATE TABLE public.store_activity_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id uuid REFERENCES public.stores(id) ON DELETE CASCADE NOT NULL,
  user_id uuid NOT NULL,
  action_type text NOT NULL,
  target_type text NOT NULL,
  target_id uuid,
  target_name text,
  details jsonb DEFAULT '{}',
  created_at timestamptz DEFAULT now()
);

-- Índices para performance
CREATE INDEX idx_store_activity_logs_store_id ON public.store_activity_logs(store_id);
CREATE INDEX idx_store_activity_logs_created_at ON public.store_activity_logs(created_at DESC);
CREATE INDEX idx_push_subscriptions_user_id ON public.push_subscriptions(user_id);

-- RLS para store_activity_logs
ALTER TABLE public.store_activity_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Store owners view own logs" ON public.store_activity_logs 
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM stores WHERE id = store_activity_logs.store_id AND user_id = auth.uid())
  );

CREATE POLICY "Store members can insert logs" ON public.store_activity_logs 
  FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM stores WHERE id = store_activity_logs.store_id AND user_id = auth.uid())
    OR EXISTS (SELECT 1 FROM store_users WHERE store_id = store_activity_logs.store_id AND user_id = auth.uid())
  );

CREATE POLICY "Admins can view all activity logs" ON public.store_activity_logs
  FOR SELECT USING (has_role(auth.uid(), 'admin'::app_role));