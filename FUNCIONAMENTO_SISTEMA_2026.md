# 📘 Arquitetura e Documentação Completa do Sistema — Aki Pro (2026)

**Data de Atualização:** 26 de Agosto de 2026  
**Versão do Sistema:** v1.0.5 Enterprise  
**Domínio Oficial da Aplicação:** `https://flowaki.lovable.app`  
**Cofre de Sessões & API:** TanStack Start / Node.js Engine / Supabase Database  
**Extensão de Navegador:** Aki Pro Session Bridge (`flow-session-bridge`)

---

## 🚀 1. Visão Geral da Arquitetura

O **Aki Pro** é uma plataforma SaaS Enterprise projetada para gerenciar e distribuir acessos compartilhados de alta performance ao **Google Flow** (`labs.google/fx/tools/flow`). 

O sistema garante que credenciais sensíveis (como os tokens JWE do NextAuth do Google) permaneçam **100% isoladas no banco de dados**, sendo injetadas diretamente no cofre de cookies do navegador via API nativa da extensão, sem nunca expor senhas ou tokens no código-fonte cliente.

```mermaid
flowchart TD
    subgraph Frontend["Frontend SaaS (flowaki.lovable.app)"]
        A["Cliente / Admin"] -->|Acessa Painel| B["React + TanStack Start UI"]
        B -->|Injecta DOM| C["#aki-auth-bridge"]
        B -->|Dispara postMessage| D["portal-bridge.js"]
    end

    subgraph Extension["Extensão Aki Pro (flow-session-bridge)"]
        D -->|Sinaliza Troca| E["background.js (Service Worker)"]
        E -->|Valida Gate & Leases| F["CookieCore.js"]
        F -->|Injeta Cookies| G["Navegador Chrome / Lemur"]
    end

    subgraph Backend["Backend & Banco de Dados (Supabase)"]
        E -->|GET /api/sync| H["API Server Engine"]
        H -->|Service Role Key| I[("Supabase Database")]
        I -->|automation_sessions & client_users| H
        H -- "JSON com 3 Cookies" --> E
    end

    subgraph GoogleTarget["Google Flow (labs.google)"]
        G -->|Cookies Válidos| J["Google NextAuth Engine"]
        J -->|Sessão Ativa| K["Google Flow Workspace (C1 / C2 / C3)"]
    end
```

---

## 🎨 2. Frontend (`PROJETO/src`)

### 2.1. Tecnologia e Estrutura
- **Framework:** React 18, Vite, TanStack Router e TanStack Start.
- **Estilização:** Vanilla CSS, Tailwind CSS com tema Dark/Cyan Glassmorphism premium.
- **Gerenciamento de Estado:** TanStack Query (`@tanstack/react-query`) para revalidação automática de sessões e logs em tempo real.

### 2.2. Rotas Principais
- `/` ou `/dashboard`: Visão geral do cliente, tempo restante de plano e atalhos rápidos.
- `/accounts`: Gerenciador de contas Google Ultra (cadastra até 20 sessões `C1` a `C20`).
- `/users`: Gerenciador de usuários/clientes (exclusivo para Administrador).
- `/logs`: Histórico de auditoria de acessos e sincronizações de cookies.

### 2.3. Integração com a Extensão (`portal-bridge.js`)
O Frontend disponibiliza dois mecanismos de ponte em tempo real com a extensão do navegador:
1. **DOM Bridge (`#aki-auth-bridge`)**:
   - Elemento HTML injetado com atributos `data-logged-in="1"` e `data-email="usuario@email.com"`.
   - A extensão lê esse elemento a cada 2,5 segundos para manter o status **Conectado** sem pedir login redundante.
2. **Barramento de Mensagens (`window.postMessage`)**:
   - Ao selecionar uma conta no seletor e clicar em **"Sincronizar (Slot C2)"**, o Frontend emite:
     ```javascript
     window.postMessage({
       type: "FLOWAKI_INJECT_COOKIES",
       action: "TRIGGER_SYNC",
       slot: "C2"
     }, "*");
     ```

### 2.4. Parser Inteligente de Cookies (`session-dialog.tsx`)
O modal de cadastro de contas conta com um **Smart Cookie Parser** que extrai os 3 tokens necessários a partir de qualquer formato:
- JSONs de extensões (*EditThisCookie*, *Cookie-Editor*, *DevTools*).
- Headers brutos em formato `Set-Cookie` ou string de chave=valor.
- Preenchimento automático instantâneo de `csrf_token`, `callback_url` e `session_token`.

---

## 🛠️ 3. Backend e Endpoints da API

Todos os endpoints utilizam a **Master Service Role Key** (`supabaseAdmin`) para ignorar restrições RLS e garantir entrega garantida.

### 3.1. `GET /api/sync` (Sincronização e Roteamento de Cookies)
- **Descrição:** Endpoint principal consumido pela extensão para validar o usuário e entregar a sessão solicitada.
- **Parâmetros Query:**
  - `email` (obrigatório): E-mail do cliente cadastrado.
  - `slot` (opcional): Identificador visual (`C1`, `C2`, `C3`...) ou `AUTO`.
  - `sessionId` (opcional): UUID imutável da conta no banco de dados.
- **Fluxo de Roteamento:**
  1. Valida se o cliente existe na tabela `client_users` e se a assinatura não está expirada/bloqueada.
  2. Se `sessionId` for enviado, localiza exatamente aquela conta por `id = sessionId`.
  3. Se `slot` for enviado (ex: `C2`), pega a 2ª conta ordenada por data de criação (`created_at ASC`).
  4. Retorna a lista de 3 cookies da conta alvo e a lista de slots disponíveis (`available_slots`).
- **Exemplo de Resposta (Status 200 OK):**
  ```json
  {
    "success": true,
    "active_slot": "C2",
    "active_session_id": "40ee5236-57ef-4936-a5ab-66ef77ada57e",
    "available_slots": [
      { "id": "c15ca189...", "key": "C1", "name": "Conta Ultra 1", "has_cookies": true, "health": "active" },
      { "id": "40ee5236...", "key": "C2", "name": "Conta Ultra 2", "has_cookies": true, "health": "active" }
    ],
    "user": {
      "email": "cliente@email.com",
      "name": "Cliente Aki Pro",
      "plan_name": "Solo Pro",
      "days_remaining": 30,
      "is_expired": false,
      "is_blocked": false
    },
    "cookies": [
      { "name": "__Host-next-auth.csrf-token", "value": "...", "domain": "labs.google", "path": "/", "secure": true, "httpOnly": true, "sameSite": "lax" },
      { "name": "__Secure-next-auth.callback-url", "value": "https%3A%2F%2Flabs.google%2Ffx%2Fpt%2Ftools%2Fflow", "domain": "labs.google", "path": "/", "secure": true, "sameSite": "lax" },
      { "name": "__Secure-next-auth.session-token", "value": "eyJhbGci...", "domain": "labs.google", "path": "/", "secure": true, "httpOnly": true, "sameSite": "lax" }
    ],
    "latest_extension_version": "1.0.5"
  }
  ```

### 3.2. `GET /api/sessions` (Listagem de Contas)
- **Descrição:** Retorna todas as contas cadastradas na tabela `automation_sessions` sem vazar tokens confidenciais para telas não autorizadas.
- **Resposta:** Array com ID, Nome da Conta, Target URL e Status de cada sessão.

### 3.3. `POST /api/sessions` (Criação e Edição de Contas)
- **Descrição:** Cria uma nova sessão ou atualiza uma existente no Supabase.
- **Body JSON:**
  ```json
  {
    "id": "uuid-opcional-para-edicao",
    "accountName": "Conta Google Ultra 3 (C3)",
    "targetUrl": "https://labs.google/fx/tools/flow",
    "csrfToken": "token|hash",
    "callbackUrl": "https%3A%2F%2Flabs.google%2Ffx%2Fpt%2Ftools%2Fflow",
    "sessionToken": "eyJhbGci..."
  }
  ```

### 3.4. `DELETE /api/sessions/:id` (Remoção de Conta)
- **Descrição:** Soft-delete ou remoção definitiva da sessão na tabela `automation_sessions`.

### 3.5. `GET /api/users` & `POST /api/users` (Gerenciamento de Clientes)
- **Descrição:** CRUD de usuários permitidos no SaaS com controle de dias de acesso e suspensão de planos.

---

## 🧩 4. Extensão do Navegador (`flow-session-bridge`)

### 4.1. Estrutura de Arquivos
- `manifest.json`: Manifest V3 com `host_permissions` ampliado para `https://flowaki.lovable.app/*`, `https://labs.google/*` e origens secundárias.
- `portal-bridge.js`: Ponte injetada no portal que lê `#aki-auth-bridge` e envia `PORTAL_AUTH_DETECTED`.
- `background.js`: Service worker principal que gerencia estados locais e executa o `syncFromBackend`.
- `cookie-core.js`: Módulo determinístico de limpeza e escrita de cookies via `chrome.cookies.set()`.
- `content.js`: Content script no Google Flow com trava anti-loop (debounce de 6s) e purga de `sessionStorage`.
- `fake-credits.js` & `fake-models-main.js`: Módulos visuais de camuflagem de saldo (45.000 créditos) e modelos (Veo 3.1).
- `watchdog-main.js` & `watchdog-isolated.js`: Módulos de integridade que encerram a sessão caso a extensão seja desativada.

### 4.2. Fluxo da Injeção de Cookies (`CookieCore.js`)
Quando uma troca de conta é solicitada:
1. **Purga Determinística (`clearSessionCookies`)**:
   Deleta especificamente os cookies `__Host-next-auth.csrf-token`, `__Secure-next-auth.callback-url` e `__Secure-next-auth.session-token` nos domínios `labs.google` e `.google.com`.
2. **Gravação Estrita RFC**:
   - `__Host-next-auth.csrf-token`: grava sem a propriedade `domain` (regra estrita RFC de cookies `__Host-`).
   - `__Secure-next-auth.session-token`: grava com `httpOnly: true`, `secure: true`, `sameSite: "lax"`.
3. **Redirecionamento Limpo**:
   O `content.js` recebe o evento `FLOWBRIDGE_SESSION_CONNECTED`, executa `sessionStorage.clear()` para purgar o cache do NextAuth em memória e redireciona para `https://labs.google/fx/tools/flow`.

---

## 🗄️ 5. Schemas do Banco de Dados (Supabase SQL)

### 5.1. Tabela `automation_sessions`
```sql
CREATE TABLE public.automation_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NULL,
  account_name TEXT NOT NULL,
  target_url TEXT NOT NULL DEFAULT 'https://labs.google/fx/tools/flow',
  csrf_token TEXT NULL,
  callback_url TEXT NULL,
  session_token TEXT NULL,
  status TEXT NOT NULL DEFAULT 'active',
  max_capacity INTEGER NOT NULL DEFAULT 5,
  active_leases_count INTEGER NOT NULL DEFAULT 0,
  health_status TEXT NOT NULL DEFAULT 'live',
  last_checked_at TIMESTAMPTZ NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ NULL
);
```

### 5.2. Tabela `client_users`
```sql
CREATE TABLE public.client_users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'user',
  plan_name TEXT NOT NULL DEFAULT 'Solo Pro',
  is_active BOOLEAN NOT NULL DEFAULT true,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

### 5.3. Tabelas de Suporte a Roteamento Enterprise (`user_session_assignments` & `session_leases`)
```sql
CREATE TABLE public.user_session_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  session_id UUID NOT NULL REFERENCES public.automation_sessions(id) ON DELETE CASCADE,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, session_id)
);

CREATE TABLE public.session_leases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  session_id UUID NOT NULL REFERENCES public.automation_sessions(id) ON DELETE CASCADE,
  device_id TEXT NOT NULL DEFAULT 'default_device',
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  heartbeat_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ NOT NULL DEFAULT (now() + interval '15 minutes'),
  UNIQUE(user_id, device_id)
);
```

---

## 📖 6. Guia Passo a Passo de Operação

### 6.1. Como Adicionar uma Nova Conta Google Flow (`C1`, `C2`, `C3`...)
1. No navegador, abra o Google Flow em uma aba limpa e faça login na conta Google desejada.
2. Abra o DevTools ou uma extensão exportadora de cookies (*EditThisCookie*) e copie os cookies.
3. Acesse o seu painel em `https://flowaki.lovable.app/accounts`.
4. Clique em **"Nova Conta"**.
5. Cole o JSON copiado no campo **"Importar JSON de Cookies (Rápido)"**.
6. O sistema preencherá os 3 campos automaticamente. Clique em **Salvar**.

### 6.2. Como Alternar Contas na Extensão
1. Clique no ícone da extensão **Aki Pro** no navegador.
2. Selecione o slot desejado no menu dropdown (ex: `Conta Google Ultra 2 (C2)`).
3. A extensão trocará os cookies, limpará o `sessionStorage` e recarregará o Google Flow logado na nova conta instantaneamente.
