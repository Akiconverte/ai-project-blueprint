# 📖 Documentação Completa do Projeto — Aki Pro (FlowAki)

> **Domínio Oficial Único:** `https://flowaki.lovable.app`  
> **Repositório:** `https://github.com/Akiconverte/ai-project-blueprint`  
> **Data da Documentação:** 25 de Agosto de 2026

---

## 📑 Sumário

1. [Visão Geral da Arquitetura](#1-visão-geral-da-arquitetura)
2. [Fluxo de Autenticação e Sincronização Ponta a Ponta](#2-fluxo-de-autenticação-e-sincronização-ponta-a-ponta)
3. [Mapeamento e Injeção de Cookies NextAuth](#3-mapeamento-e-injeção-de-cookies-nextauth)
4. [Regras de Manipulação no Google Flow (Vídeo vs Imagem)](#4-regras-de-manipulação-no-google-flow-vídeo-vs-imagem)
5. [Ocultação Completa de Créditos e Disfarce de UI](#5-ocultação-completa-de-créditos-e-disfarce-de-ui)
6. [Estrutura de Pastas e Arquivos](#6-estrutura-de-pastas-e-arquivos)
7. [Guia de Operação e Cadastro de Contas](#7-guia-de-operação-e-cadastro-de-contas)

---

## 1. Visão Geral da Arquitetura

O sistema **Aki Pro** é uma solução de orquestração de sessões e controle de consumo de IA para o **Google Flow AI Creative Studio** (`labs.google/fx/tools/flow`). 

Ele é composto por 3 camadas integradas:

```
┌─────────────────────────────────────────────────────────────┐
│                 PORTAL WEB (Lovable / TanStack Start)       │
│               URL: https://flowaki.lovable.app              │
│  - Dashboard do Cliente & Painel Master                     │
│  - Gestão de Contas Google Flow (Cofre de Cookies C1 a C5)  │
│  - Endpoint /api/sync (Entrega dinâmica de credenciais)     │
└──────────────────────────────┬──────────────────────────────┘
                               │
                               ▼
┌─────────────────────────────────────────────────────────────┐
│                 BANCO DE DADOS (Supabase PostgreSQL)         │
│  - automation_sessions (Contas e cookies Google Flow)       │
│  - client_users (Clientes, planos, prazos e bloqueios)      │
└──────────────────────────────┬──────────────────────────────┘
                               │
                               ▼
┌─────────────────────────────────────────────────────────────┐
│                 EXTENSÃO GOOGLE CHROME (Manifest V3)        │
│  - portal-bridge.js (Detecta login em flowaki.lovable.app)  │
│  - background.js (Service Worker de sincronização e alarm)  │
│  - cookie-core.js (Injeção precisa de cookies em labs.google│
│  - fake-models-main.js (Força Low Priority em vídeos)       │
│  - fake-credits.js & early-credits.css (Oculta créditos)    │
└──────────────────────────────┬──────────────────────────────┘
                               │
                               ▼
┌─────────────────────────────────────────────────────────────┐
│                 GOOGLE FLOW AI CREATIVE STUDIO              │
│               URL: https://labs.google/fx/tools/flow        │
│  - Sessão autenticada sem tela de login                     │
│  - Geração de vídeo restrita a Low Priority (sem custo)     │
│  - Geração de imagens 100% liberada e sem restrições        │
└─────────────────────────────────────────────────────────────┘
```

---

## 2. Fluxo de Autenticação e Sincronização Ponta a Ponta

1. **Login no Portal:** O usuário faz login em `https://flowaki.lovable.app/login` com suas credenciais.
2. **Ponte de Dados (DOM Bridge):** O componente `AppShell` renderiza a tag invisível `<div id="aki-auth-bridge" data-logged-in="1" data-email="..." />`.
3. **Detecção pela Extensão:** O script `portal-bridge.js` lê esses dados e envia uma mensagem `PORTAL_AUTH_DETECTED` para o Service Worker (`background.js`).
4. **Requisição de Cookies:** O Service Worker consulta `https://flowaki.lovable.app/api/sync?slot=C1&email=...`.
5. **Resolução no Backend:** O endpoint `/api/sync` busca no Supabase a conta correspondente ao slot (`automation_sessions[slotIndex]`). Se o slot ainda não tiver conta específica, faz fallback para a conta ativa (`rows[0]`).
6. **Injeção no Navegador:** O `CookieCore` grava os 3 cookies NextAuth no domínio `https://labs.google/`.
7. **Acesso Direto:** Ao abrir o Google Flow, a sessão é reconhecida nativamente pelo servidor do Google, abrindo os projetos sem solicitar login.

---

## 3. Mapeamento e Injeção de Cookies NextAuth

Para o Google Flow reconhecer a sessão sem expirar ou redirecionar para `accounts.google.com/info/sessionexpired`, os cookies são injetados com as seguintes diretivas exatas:

| Nome do Cookie | URL Alvo | Path | Secure | HttpOnly | SameSite | Escopo de Domínio |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `__Host-next-auth.csrf-token` | `https://labs.google/` | `/` | `true` | `true` | `lax` | **Host-only** (atributo `domain` omitido) |
| `__Secure-next-auth.callback-url` | `https://labs.google/` | `/` | `true` | `false` | `lax` | **Host-only** (`labs.google`) |
| `__Secure-next-auth.session-token` | `https://labs.google/` | `/` | `true` | `true` | `lax` | **Host-only** (`labs.google`) |

> **Nota de Segurança:** A limpeza de cookies pré-injeção remove apenas tokens obsoletos, sem utilizar temporizadores de autodestruição que possam deslogar o usuário em navegações subsequentes.

---

## 4. Regras de Manipulação no Google Flow (Vídeo vs Imagem)

As regras de manipulação de requisições de geração de IA funcionam da seguinte forma:

### 🎥 Geração de VÍDEO (Low Priority Exclusivo)
* **Modelos Ocultados:** Todos os modelos pagos/pesados (Veo 3.1 Quality, Fast, Omni Flash) são ocultados do seletor da interface.
* **Opção Disponível:** Apenas **`Low Priority`** fica visível e selecionável.
* **Interceptação de Rede:** O script `fake-models-main.js` (executado no `world: "MAIN"`) intercepta as chamadas `fetch` e `XMLHttpRequest` enviadas para a API do Google e reescreve o parâmetro `videoModelKey` / `video_model_key` para:
  * `veo_3_1_i2v_lite_low_priority` ou `VEO_3_1_I2V_LITE_LOW_PRIORITY`.
* **Benefício:** Permite geração de vídeo contínua sem consumir os créditos principais da conta.

### 🖼️ Geração de IMAGENS (Totalmente Liberada)
* As chamadas de geração de imagem (modelos contendo `imagen`, `upsampler`, `gem_pix`, `nano_banana`) são **ignoradas pelo filtro de reescrita** (`return raw`).
* Todas as opções e ferramentas de imagem funcionam normalmente e sem restrições.

---

## 5. Ocultação Completa de Créditos e Disfarce de UI

Para evitar que o usuário visualize créditos zerados ou seja induzido a comprar créditos do Google, foram aplicadas camadas duplas de ocultação:

1. **Camada CSS Precoce (`early-credits.css` no `document_start`):**
   * Oculta via CSS com prioridade máxima (`!important`) todos os links para `flow_ai_credits_page` e `one.google.com/ai`.
   * Oculta os cards de créditos e caixas informativas no menu de perfil, na barra superior e nos modais.
2. **Camada JavaScript (`fake-credits.js` no `document_idle`):**
   * O `paintProfileCredits` varre e remove qualquer elemento ou contêiner contendo:
     * `0 Créditos do Google Flow`
     * `0 Créditos de IA`
     * `Usados quando você fica sem créditos do Google Flow`
     * Ícones `ie_filter_auto` e `circle_spark`.

---

## 6. Estrutura de Pastas e Arquivos

```text
flowdv/
├── PROJETO/                            # Projeto Web Principal (Lovable / GitHub)
│   ├── src/
│   │   ├── server.ts                   # Backend principal com endpoint /api/sync
│   │   ├── routes/
│   │   │   ├── index.tsx               # Dashboard do usuário com botão Open Workspace
│   │   │   ├── accounts.tsx            # Gestão de Contas (Cofre de Cookies C1-C5)
│   │   │   ├── users.tsx               # Gestão de Clientes e Prazos
│   │   │   └── api/sync.ts             # Rota API de sincronização
│   │   └── components/
│   │       ├── app-shell.tsx           # Layout com #aki-auth-bridge
│   │       └── session-card.tsx        # Card de conta com botão Abrir Flow
│   └── extension-aki-pro/              # Build da extensão no repositório
│
├── flow-session-bridge/                # Pasta principal da extensão Chrome
│   ├── manifest.json                   # Configuração Manifest V3
│   ├── background.js                   # Service worker de background
│   ├── cookie-core.js                  # Mecanismo de escrita de cookies
│   ├── portal-bridge.js                # Comunicação portal ↔ extensão
│   ├── fake-models-main.js             # Low Priority de vídeo (MAIN world)
│   ├── fake-credits.js                 # Disfarce e ocultação de créditos
│   ├── early-credits.css               # CSS de ocultação precoce
│   ├── watchdog-isolated.js            # Monitor de sessão
│   ├── popup.html                      # Popup da extensão
│   └── popup.js                        # Lógica do popup (seleção C1-C5)
│
└── flowaki/                            # Cópia sincronizada da extensão
```

---

## 7. Guia de Operação e Cadastro de Contas

### Como Instalar ou Atualizar a Extensão no Chrome:
1. Abra o Google Chrome e digite `chrome://extensions` na barra de endereços.
2. Ative a opção **Modo do desenvolvedor** no canto superior direito.
3. Clique em **Carregar sem compactação** e selecione a pasta:
   * `c:\Users\w11\Downloads\flowdv\flow-session-bridge` (ou `flowaki`).
4. Caso já esteja instalada, basta clicar no ícone de **Recarregar (seta circular)**.

### Como Cadastrar Novas Contas Google Flow (Slots C1 a C5):
1. Acesse `https://flowaki.lovable.app/accounts` como Administrador Master.
2. Clique em **Adicionar conta** ou **Cookies** em uma conta existente.
3. Cole os 3 cookies extraídos de uma conta Google Flow conectada:
   * `__Host-next-auth.csrf-token`
   * `__Secure-next-auth.callback-url`
   * `__Secure-next-auth.session-token`
4. Clique em **Salvar**. A conta fica imediatamente disponível para todos os clientes no slot correspondente.
