import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { ArrowRight, CheckCircle2, Lock, Mail, Scissors, Sparkles, User } from 'lucide-react';
import React, { useState } from 'react';
import { toast } from 'sonner';

import { agendgestStore } from '@/lib/agendgest-store';

export const Route = createFileRoute('/auth')({
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('leo@gmail.com');
  const [senha, setSenha] = useState('[REDACTED]');
  const [loading, setLoading] = useState(false);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    setTimeout(() => {
      setLoading(false);
      const cleanEmail = email.toLowerCase().trim();

      // Salva usuário no localStorage para o useAuth reconhecer o email exato
      try {
        const mockAuthSession = {
          currentSession: { user: { email: cleanEmail } },
          user: { email: cleanEmail }
        };
        localStorage.setItem("aki_pro_supabase_auth_token", JSON.stringify(mockAuthSession));
      } catch (err) {}

      if (cleanEmail === 'salao@agendgest.com' || cleanEmail === 'belleza@agendgest.com') {
        agendgestStore.setEmpresaAtiva(2);
        toast.success('Bem-vindo(a) ao Luminary Studio & Salón de Belleza!');
        navigate({ to: '/' });
      } else {
        agendgestStore.setEmpresaAtiva(1);
        toast.success(`Sessão iniciada como ${cleanEmail}!`);
        navigate({ to: '/' });
      }
    }, 400);
  };

  const handleQuickFill = (testEmail: string, testPass: string, empresaId: number) => {
    setEmail(testEmail);
    setSenha(testPass);
    agendgestStore.setEmpresaAtiva(empresaId);
    try {
      const mockAuthSession = {
        currentSession: { user: { email: testEmail } },
        user: { email: testEmail }
      };
      localStorage.setItem("aki_pro_supabase_auth_token", JSON.stringify(mockAuthSession));
    } catch (err) {}
    toast.info(`Selecionado: ${empresaId === 1 ? '💈 Imperio Barbershop' : '💅 Luminary Salón'} (${testEmail})`);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#1a1f2c] via-[#242934] to-[#12161f] flex flex-col justify-center items-center p-4 relative overflow-hidden">
      {/* Background Glow Effects */}
      <div className="absolute -top-32 -left-32 w-96 h-96 bg-[#7366ff]/20 rounded-full blur-3xl pointer-events-none"></div>
      <div className="absolute -bottom-32 -right-32 w-96 h-96 bg-[#54ba4a]/15 rounded-full blur-3xl pointer-events-none"></div>

      <div className="max-w-md w-full bg-white/95 backdrop-blur-md rounded-3xl shadow-[0_20px_50px_rgba(0,0,0,0.3)] border border-white/20 overflow-hidden relative z-10">
        {/* Header Agendgest */}
        <div className="p-8 text-center bg-gradient-to-tr from-[#1f242d] via-[#242934] to-[#2c3340] text-white relative border-b border-white/10">
          <div className="flex justify-center mb-3">
            <div className="p-3 rounded-2xl bg-white/10 backdrop-blur-sm border border-white/15 shadow-inner">
              <img
                src="/assets/logo-agendgest-A.png"
                alt="Agendgest"
                className="h-10 object-contain drop-shadow-md"
              />
            </div>
          </div>
          <h1 className="text-base font-extrabold tracking-tight text-white mb-1">
            AgendGest <span className="text-[#7366ff]">2.0</span>
          </h1>
          <p className="text-xs text-slate-300 font-medium">
            Plataforma SaaS Profissional de Gestão & Agendamentos
          </p>
        </div>

        {/* Form Body */}
        <div className="p-8">
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                E-mail de Acesso
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="seu@email.com"
                  className="w-full pl-10 pr-4 py-2.5 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#7366ff]"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-semibold text-slate-700">
                  Senha
                </label>
                <span className="text-[11px] text-[#7366ff] font-medium cursor-pointer hover:underline">
                  Esqueceu a senha?
                </span>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="password"
                  required
                  value={senha}
                  onChange={(e) => setSenha(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-4 py-2.5 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#7366ff]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 py-3 px-4 rounded-xl bg-[#7366ff] hover:bg-[#5e50f9] text-white text-xs font-bold shadow-[0_4px_15px_rgba(115,102,255,0.35)] flex items-center justify-center gap-2 transition disabled:opacity-50"
            >
              {loading ? (
                <span>Autenticando...</span>
              ) : (
                <>
                  <span>Entrar no Sistema</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Quick Test Accounts Box */}
          <div className="mt-6 pt-5 border-t border-slate-100">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 mb-2.5">
              <Sparkles className="w-4 h-4 text-[#7366ff]" />
              <span>Demonstração SaaS — Estabelecimentos Prontos:</span>
            </div>

            <div className="space-y-2">
              <button
                type="button"
                onClick={() => handleQuickFill('admin@agendgest.com', '123456', 1)}
                className="w-full text-left p-3 rounded-xl bg-slate-50 hover:bg-[#7366ff]/5 border border-slate-200/80 hover:border-[#7366ff]/40 transition flex items-center justify-between group"
              >
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm">💈</span>
                    <p className="text-xs font-bold text-slate-800 group-hover:text-[#7366ff]">
                      Imperio Barbershop (Barbearia • Bolívia)
                    </p>
                  </div>
                  <p className="text-[11px] text-slate-500 font-mono mt-0.5">
                    admin@agendgest.com • 123456 (Bs. Bolivianos)
                  </p>
                </div>
                <span className="text-[11px] font-semibold text-[#7366ff] px-2 py-0.5 rounded bg-[#7366ff]/10">
                  Acessar
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleQuickFill('salao@agendgest.com', '123456', 2)}
                className="w-full text-left p-3 rounded-xl bg-slate-50 hover:bg-[#f73164]/5 border border-slate-200/80 hover:border-[#f73164]/40 transition flex items-center justify-between group"
              >
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm">💅</span>
                    <p className="text-xs font-bold text-slate-800 group-hover:text-[#f73164]">
                      Luminary Studio (Salão de Beleza • Bolívia)
                    </p>
                  </div>
                  <p className="text-[11px] text-slate-500 font-mono mt-0.5">
                    salao@agendgest.com • 123456 (Bs. Bolivianos)
                  </p>
                </div>
                <span className="text-[11px] font-semibold text-[#f73164] px-2 py-0.5 rounded bg-[#f73164]/10">
                  Acessar
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
