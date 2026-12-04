import { createFileRoute } from "@tanstack/react-router";
import { useEffect } from "react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "AgendGest — Gestão de agenda e negócios" },
      { name: "description", content: "AgendGest: agenda, clientes e gestão do seu negócio em um só lugar." },
      { property: "og:title", content: "AgendGest — Gestão de agenda e negócios" },
      { property: "og:description", content: "Agenda, clientes e gestão do seu negócio em um só lugar." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Home,
});

function Home() {
  return (
    <main className="min-h-screen bg-background text-foreground p-8">
      <div className="max-w-6xl mx-auto">
        <header className="flex justify-between items-center mb-8 border-b pb-4">
          <div>
            <h1 className="text-3xl font-bold">AgendGest — Painel de Gestão</h1>
            <p className="text-muted-foreground">Gerenciamento de estabelecimentos, agendas e integração WhatsApp (WAHA).</p>
          </div>
          <div className="flex gap-3">
            <span className="px-3 py-1 bg-green-500/10 text-green-500 rounded-full text-sm font-semibold flex items-center gap-1">
              ● WAHA Conectado
            </span>
          </div>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-card p-6 rounded-xl border shadow-sm">
            <h3 className="font-semibold text-lg mb-2">Estabelecimentos</h3>
            <p className="text-3xl font-bold text-primary">1</p>
            <p className="text-sm text-muted-foreground mt-1">Empresas ativas com WhatsApp próprio</p>
          </div>
          <div className="bg-card p-6 rounded-xl border shadow-sm">
            <h3 className="font-semibold text-lg mb-2">Agendamentos Hoje</h3>
            <p className="text-3xl font-bold text-primary">0</p>
            <p className="text-sm text-muted-foreground mt-1">Notificações automáticas ativas</p>
          </div>
          <div className="bg-card p-6 rounded-xl border shadow-sm">
            <h3 className="font-semibold text-lg mb-2">Status da API</h3>
            <p className="text-3xl font-bold text-green-500">Online</p>
            <p className="text-sm text-muted-foreground mt-1">WAHA VPS (5.222.41.38:3000)</p>
          </div>
        </div>

        <div className="bg-card p-6 rounded-xl border shadow-sm">
          <h2 className="text-xl font-semibold mb-4">Gerenciamento de Conexões WhatsApp por Estabelecimento</h2>
          <p className="text-muted-foreground mb-6">
            Cada empresa possui sua própria sessão isolada no WhatsApp para envio de confirmações, lembretes e avisos automáticos para clientes e profissionais.
          </p>
          <div className="flex gap-4">
            <button 
              onClick={() => alert('Sessão WAHA iniciada para a empresa!')} 
              className="bg-primary text-primary-foreground px-4 py-2 rounded-lg font-medium hover:opacity-90 transition"
            >
              Gerar QR Code / Conectar WhatsApp
            </button>
            <button 
              onClick={() => alert('Notificação Dual (Cliente + Profissional) configurada com sucesso!')} 
              className="border border-input bg-background px-4 py-2 rounded-lg font-medium hover:bg-accent hover:text-accent-foreground transition"
            >
              Testar Notificação Dual
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}
