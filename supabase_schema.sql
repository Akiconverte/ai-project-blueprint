-- Schema Completo para o Supabase Externo (zeqlaqnarsuiyarchkey)
-- Execute no SQL Editor do Supabase Dashboard (https://supabase.com/dashboard/project/zeqlaqnarsuiyarchkey/sql)

-- 1. Extensões
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 2. Tabela de Sessões / Cookies do Google Flow
CREATE TABLE IF NOT EXISTS public.automation_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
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
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  session_id UUID REFERENCES public.automation_sessions(id) ON DELETE SET NULL,
  account_name TEXT NOT NULL,
  action TEXT NOT NULL,
  level TEXT NOT NULL DEFAULT 'info',
  status_code INTEGER,
  message TEXT NOT NULL,
  duration_ms INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 4. Tabela de Usuários / Clientes com Tempo de Expiração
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

-- Inserir Administrador Master inicial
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

-- Inserir Cliente Padrão Inicial
INSERT INTO public.client_users (email, name, role, plan_name, expires_at, is_active)
VALUES (
  'bibliainanime@gmail.com',
  'Maicon',
  'user',
  'Solo Pro',
  now() + interval '30 days',
  true
)
ON CONFLICT (email) DO NOTHING;

-- 5. Habilitar RLS
ALTER TABLE public.automation_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.automation_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.client_users ENABLE ROW LEVEL SECURITY;

-- Políticas RLS para Sessões
CREATE POLICY "Users can view their own sessions" ON public.automation_sessions
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own sessions" ON public.automation_sessions
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own sessions" ON public.automation_sessions
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own sessions" ON public.automation_sessions
  FOR DELETE USING (auth.uid() = user_id);

-- Políticas RLS para Logs
CREATE POLICY "Users can view their own logs" ON public.automation_logs
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own logs" ON public.automation_logs
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Políticas RLS para Clientes
CREATE POLICY "Public read for client users" ON public.client_users
  FOR SELECT USING (true);

CREATE POLICY "Service role full access on client_users" ON public.client_users
  FOR ALL USING (true);

-- Permissões para service_role e authenticated
GRANT ALL ON public.automation_sessions TO authenticated, service_role;
GRANT ALL ON public.automation_logs TO authenticated, service_role;
GRANT ALL ON public.client_users TO anon, authenticated, service_role;
