-- Schema Completo e Permissivo para o Supabase Externo (zeqlaqnarsuiyarchkey)
-- Execute no SQL Editor do Supabase: https://supabase.com/dashboard/project/zeqlaqnarsuiyarchkey/sql

-- 1. Extensões
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 2. Tabela de Sessões / Cookies do Google Flow
CREATE TABLE IF NOT EXISTS public.automation_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID,
  account_name TEXT NOT NULL,
  target_url TEXT NOT NULL DEFAULT 'https://labs.google/fx/tools/flow',
  csrf_token TEXT NOT NULL DEFAULT '',
  callback_url TEXT NOT NULL DEFAULT '',
  session_token TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'unknown',
  last_checked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ
);

-- 3. Tabela de Logs de Automação
CREATE TABLE IF NOT EXISTS public.automation_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID,
  session_id UUID REFERENCES public.automation_sessions(id) ON DELETE SET NULL,
  account_name TEXT NOT NULL,
  action TEXT NOT NULL,
  level TEXT NOT NULL DEFAULT 'info',
  status_code INTEGER,
  message TEXT NOT NULL,
  duration_ms INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 4. Tabela de Clientes com Tempo de Expiração
CREATE TABLE IF NOT EXISTS public.client_users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'user',
  plan_name TEXT NOT NULL DEFAULT 'Solo Pro',
  expires_at TIMESTAMPTZ NOT NULL DEFAULT (now() + interval '30 days'),
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 5. Inserir Administrador Master inicial
INSERT INTO public.client_users (email, name, role, plan_name, expires_at, is_active)
VALUES (
  'akiconvertemarketing@gmail.com',
  'Administrador Master',
  'admin',
  'Master Lifetime',
  now() + interval '3650 days',
  true
)
ON CONFLICT (email) DO UPDATE SET
  role = 'admin',
  plan_name = 'Master Lifetime',
  is_active = true;

-- 6. Habilitar RLS e Criar Políticas Permissivas para a Aplicação
ALTER TABLE public.automation_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.automation_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.client_users ENABLE ROW LEVEL SECURITY;

-- Limpa políticas antigas
DROP POLICY IF EXISTS "Users can view their own sessions" ON public.automation_sessions;
DROP POLICY IF EXISTS "Users can insert their own sessions" ON public.automation_sessions;
DROP POLICY IF EXISTS "Users can update their own sessions" ON public.automation_sessions;
DROP POLICY IF EXISTS "Users can delete their own sessions" ON public.automation_sessions;
DROP POLICY IF EXISTS "Allow authenticated full access to automation_sessions" ON public.automation_sessions;
DROP POLICY IF EXISTS "Allow all on automation_sessions" ON public.automation_sessions;

CREATE POLICY "Allow all on automation_sessions" ON public.automation_sessions
  FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Users can view their own logs" ON public.automation_logs;
DROP POLICY IF EXISTS "Users can insert their own logs" ON public.automation_logs;
DROP POLICY IF EXISTS "Allow all on automation_logs" ON public.automation_logs;

CREATE POLICY "Allow all on automation_logs" ON public.automation_logs
  FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Public read for client users" ON public.client_users;
DROP POLICY IF EXISTS "Service role full access on client_users" ON public.client_users;
DROP POLICY IF EXISTS "Allow all on client_users" ON public.client_users;

CREATE POLICY "Allow all on client_users" ON public.client_users
  FOR ALL USING (true) WITH CHECK (true);

-- Permissões totais para anon, authenticated e service_role
GRANT ALL ON public.automation_sessions TO anon, authenticated, service_role;
GRANT ALL ON public.automation_logs TO anon, authenticated, service_role;
GRANT ALL ON public.client_users TO anon, authenticated, service_role;
