-- Migration de Roteamento Inteligente e Atribuição Dinâmica de Contas (Aki Pro)

-- 1. Novos campos na tabela automation_sessions para controle de capacidade
ALTER TABLE public.automation_sessions 
ADD COLUMN IF NOT EXISTS max_capacity INTEGER NOT NULL DEFAULT 5,
ADD COLUMN IF NOT EXISTS active_leases_count INTEGER NOT NULL DEFAULT 0,
ADD COLUMN IF NOT EXISTS health_status TEXT NOT NULL DEFAULT 'live';

-- 2. Tabela de Atribuições de Sessões a Usuários
CREATE TABLE IF NOT EXISTS public.user_session_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  session_id UUID NOT NULL REFERENCES public.automation_sessions(id) ON DELETE CASCADE,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, session_id)
);

-- 3. Tabela de Leases Ativos (Heartbeat e Dispositivos)
CREATE TABLE IF NOT EXISTS public.session_leases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  session_id UUID NOT NULL REFERENCES public.automation_sessions(id) ON DELETE CASCADE,
  device_id TEXT NOT NULL DEFAULT 'default_device',
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  heartbeat_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ NOT NULL DEFAULT (now() + interval '15 minutes'),
  UNIQUE(user_id, device_id)
);

-- Habilitar RLS permissivo para as novas tabelas
ALTER TABLE public.user_session_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.session_leases ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow full access for authenticated users to assignments"
ON public.user_session_assignments FOR ALL USING (true);

CREATE POLICY "Allow full access for authenticated users to leases"
ON public.session_leases FOR ALL USING (true);
