CREATE TABLE public.automation_sessions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  account_name TEXT NOT NULL,
  target_url TEXT NOT NULL DEFAULT '',
  csrf_token TEXT NOT NULL DEFAULT '',
  callback_url TEXT NOT NULL DEFAULT '',
  session_token TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'unknown' CHECK (status IN ('unknown', 'active', 'expired')),
  last_checked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ
);

CREATE INDEX idx_automation_sessions_user_id ON public.automation_sessions (user_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.automation_sessions TO authenticated;
GRANT ALL ON public.automation_sessions TO service_role;

ALTER TABLE public.automation_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage their own automation sessions"
  ON public.automation_sessions FOR ALL TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE TABLE public.automation_logs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  session_id UUID REFERENCES public.automation_sessions(id) ON DELETE CASCADE,
  account_name TEXT NOT NULL DEFAULT '',
  action TEXT NOT NULL,
  level TEXT NOT NULL DEFAULT 'info' CHECK (level IN ('info', 'success', 'error')),
  status_code INTEGER,
  message TEXT NOT NULL DEFAULT '',
  duration_ms INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_automation_logs_user_created ON public.automation_logs (user_id, created_at DESC);
CREATE INDEX idx_automation_logs_session_id ON public.automation_logs (session_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.automation_logs TO authenticated;
GRANT ALL ON public.automation_logs TO service_role;

ALTER TABLE public.automation_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage their own automation logs"
  ON public.automation_logs FOR ALL TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

CREATE TRIGGER update_automation_sessions_updated_at
  BEFORE UPDATE ON public.automation_sessions
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();