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
  useEffect(() => {
    // Redireciona automaticamente para o dashboard ou painel se estiver na raiz
    window.location.href = "/dashboard/projects";
  }, []);

  return (
    <main className="flex min-h-screen items-center justify-center px-6">
      <section className="max-w-xl rounded-2xl bg-card p-10 text-center">
        <h1 className="text-4xl font-extrabold text-primary">AgendGest</h1>
        <p className="mt-4 text-muted-foreground">
          Carregando o painel de gestão... Redirecionando.
        </p>
      </section>
    </main>
  );
}
