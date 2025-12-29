-- 1. Tabela de Metas/Goals da Plataforma
CREATE TABLE public.platform_goals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  metric_type TEXT NOT NULL CHECK (metric_type IN ('revenue', 'stores', 'orders', 'customers')),
  target_value NUMERIC NOT NULL,
  period_type TEXT NOT NULL CHECK (period_type IN ('monthly', 'quarterly', 'yearly')),
  period_start DATE NOT NULL,
  period_end DATE NOT NULL,
  achieved_value NUMERIC DEFAULT 0,
  created_by UUID,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- 2. Tabela de Solicitações LGPD/Compliance
CREATE TABLE public.compliance_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  user_email TEXT,
  user_name TEXT,
  request_type TEXT NOT NULL CHECK (request_type IN ('data_export', 'data_deletion', 'consent_withdrawal')),
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'completed', 'rejected')),
  requested_data JSONB DEFAULT '{}',
  processed_by UUID,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  processed_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ
);

-- 3. Tabela de Sessões Ativas (para gestão de segurança)
CREATE TABLE public.admin_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  user_email TEXT,
  ip_address TEXT,
  user_agent TEXT,
  last_activity_at TIMESTAMPTZ DEFAULT now(),
  created_at TIMESTAMPTZ DEFAULT now(),
  is_active BOOLEAN DEFAULT true
);

-- 4. Tabela de Alertas do Sistema
CREATE TABLE public.system_alerts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  alert_type TEXT NOT NULL CHECK (alert_type IN ('security', 'performance', 'revenue', 'churn', 'system')),
  severity TEXT DEFAULT 'info' CHECK (severity IN ('info', 'warning', 'critical')),
  title TEXT NOT NULL,
  message TEXT,
  is_read BOOLEAN DEFAULT false,
  is_resolved BOOLEAN DEFAULT false,
  resolved_by UUID,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT now(),
  resolved_at TIMESTAMPTZ
);

-- 5. Tabela de Health Check do Sistema
CREATE TABLE public.system_health_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  check_type TEXT NOT NULL CHECK (check_type IN ('database', 'storage', 'api', 'edge_functions')),
  status TEXT NOT NULL CHECK (status IN ('healthy', 'degraded', 'down')),
  response_time_ms INTEGER,
  error_message TEXT,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS on all tables
ALTER TABLE public.platform_goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.compliance_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.system_alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.system_health_logs ENABLE ROW LEVEL SECURITY;

-- RLS Policies for platform_goals
CREATE POLICY "Admins can manage all goals" ON public.platform_goals
FOR ALL USING (has_role(auth.uid(), 'admin'::app_role));

-- RLS Policies for compliance_requests
CREATE POLICY "Admins can manage all compliance requests" ON public.compliance_requests
FOR ALL USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Users can view own compliance requests" ON public.compliance_requests
FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can create own compliance requests" ON public.compliance_requests
FOR INSERT WITH CHECK (auth.uid() = user_id);

-- RLS Policies for admin_sessions
CREATE POLICY "Admins can manage all sessions" ON public.admin_sessions
FOR ALL USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Users can view own sessions" ON public.admin_sessions
FOR SELECT USING (auth.uid() = user_id);

-- RLS Policies for system_alerts
CREATE POLICY "Admins can manage all alerts" ON public.system_alerts
FOR ALL USING (has_role(auth.uid(), 'admin'::app_role));

-- RLS Policies for system_health_logs
CREATE POLICY "Admins can manage all health logs" ON public.system_health_logs
FOR ALL USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can insert health logs" ON public.system_health_logs
FOR INSERT WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

-- Trigger for updated_at on platform_goals
CREATE TRIGGER update_platform_goals_updated_at
  BEFORE UPDATE ON public.platform_goals
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();