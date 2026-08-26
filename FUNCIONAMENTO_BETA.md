# Aki Pro (Google Flow AI) — Documentação Completa de Funcionamento Beta

> **Versão:** 1.0.5 Beta (Versão Estável e Blindada)  
> **Portal Oficial:** `https://flowaki.lovable.app`  
> **Target:** Google Flow (`https://labs.google/fx/tools/flow`)  
> **Branding Oficial:** Aki Pro / Aki Flow

---

## 1. Visão Geral do Sistema

O **Aki Pro** é uma plataforma corporativa integrada de automação, gerenciamento de sessões e segurança para o **Google Flow AI**. O sistema permite que múltiplos usuários clientes utilizem instâncias do Google Flow com recursos e ferramentas de IA (geração de vídeo e imagens) sem expor credenciais diretas das contas Google e com controle rigoroso de expiração, bloqueio e auditoria.

### Componentes da Arquitetura:
```
┌─────────────────────────────────────────────────────────────┐
│                    PORTAL WEB OFICIAL                       │
│               (https://flowaki.lovable.app)                 │
│         TanStack Start + React + Tailwind + Supabase        │
└──────────────────────────────┬──────────────────────────────┘
                               │
            ┌──────────────────┴──────────────────┐
            ▼                                     ▼
┌───────────────────────┐             ┌───────────────────────┐
│     BANCO DE DADOS    │             │   EXTENSÃO AKI PRO    │
│       (SUPABASE)      │◄───────────►│     (MANIFEST V3)     │
│ automation_sessions   │  /api/sync  │  Service Worker +     │
│ client_users          │ (Autorizado)│  Isolated Scripts +   │
└───────────────────────┘             │  DOM Bridge & Models  │
                                      └───────────┬───────────┘
                                                  │ (Injeção de Cookies)
                                                  ▼
                                      ┌───────────────────────┐
                                      │      GOOGLE FLOW      │
                                      │  (labs.google/fx/...) │
                                      │  Low Priority Only +  │
                                      │  Branding Aki Flow    │
                                      └───────────────────────┘
```

---

## 2. Banco de Dados (Supabase)

O banco de dados relacional armazena tanto as credenciais das contas mestres do Google Flow quanto a gestão de clientes e validade dos planos.

### 2.1. Tabela: `automation_sessions`
Armazena os cookies NextAuth das contas Google provisionadas para injeção.

| Campo | Tipo | Descrição |
| :--- | :--- | :--- |
| `id` | `UUID` (Primary Key) | Identificador estável permanente da conta |
| `account_name` | `TEXT` | Nome amigável (ex: "Conta Google Ultra 1") |
| `target_url` | `TEXT` | URL alvo (`https://labs.google/fx/tools/flow`) |
| `csrf_token` | `TEXT` | Valor do cookie `__Host-next-auth.csrf-token` |
| `callback_url` | `TEXT` | Valor do cookie `__Secure-next-auth.callback-url` |
| `session_token` | `TEXT` | Token JWE `__Secure-next-auth.session-token` |
| `is_active` | `BOOLEAN` | Status de ativação da conta |
| `created_at` | `TIMESTAMPTZ` | Data de criação |
| `deleted_at` | `TIMESTAMPTZ` | Soft delete (quando excluída) |

### 2.2. Tabela: `client_users`
Armazena o cadastro e o controle de acesso de cada cliente.

| Campo | Tipo | Descrição |
| :--- | :--- | :--- |
| `id` | `UUID` (Primary Key) | Identificador do usuário |
| `email` | `TEXT` (Unique) | E-mail do cliente (chave de busca) |
| `name` | `TEXT` | Nome de exibição |
| `role` | `TEXT` | Papel (`admin` ou `user`) |
| `plan_name` | `TEXT` | Nome do plano (`Solo Pro`, `Master Lifetime`, etc.) |
| `expires_at` | `TIMESTAMPTZ` | Data e hora exata de expiração do acesso |
| `is_active` | `BOOLEAN` | Flag de bloqueio/desbloqueio manual |
| `created_at` | `TIMESTAMPTZ` | Data de cadastro |

---

## 3. Backend e Endpoints de API

O backend roda em ambiente Edge / Node.js (TanStack Start Server Functions) integrado ao Supabase com Service Role Key mantida exclusivamente no servidor.

### 3.1. Endpoint Principal: `GET /api/sync`
Responsável pela autorização estrita e entrega pontual dos cookies.

* **Parâmetros:**
  * `email` *(obrigatório)*: E-mail do usuário autenticado no portal.
  * `sessionId` *(opcional)*: UUID estável da conta Google desejada.
  * `slot` *(opcional - fallback)*: Chave de apresentação (`C1`, `C2`...).

* **Fluxo de Validação de Segurança:**
  1. Se `email` não for enviado $\rightarrow$ Retorna **HTTP 401 Unauthorized** com `cookies: []`.
  2. Consulta o registro em `client_users`:
     * Se não existir $\rightarrow$ **HTTP 403 Forbidden**, `is_expired: true`, `cookies: []`.
     * Se `is_active === false` $\rightarrow$ **HTTP 403 Forbidden**, `is_blocked: true`, `cookies: []`.
     * Se `Date.now() >= expires_at` $\rightarrow$ **HTTP 403 Forbidden**, `is_expired: true`, `cookies: []`.
  3. Se o usuário for válido e ativo:
     * Localiza a sessão solicitada pelo `sessionId` (UUID permanente).
     * Monta os cookies NextAuth correspondentes apenas àquela sessão.
     * Mapeia a lista de slots disponíveis de forma opaca (sem expor tokens ou dados de terceiros).
     * Retorna **HTTP 200 OK** com os cookies autorizados e cálculo preciso de tempo restante.

### 3.2. Endpoints Administrativos
* `GET /api/sessions` — Lista todas as contas cadastradas com seus tokens (exclusivo admin).
* `POST /api/sessions` — Cria ou atualiza uma conta Google Flow com CSRF e Session Token.
* `DELETE /api/sessions/:id` — Remove uma conta do pool.
* `GET /api/admin/users/list` — Lista todos os clientes com data de expiração e status.
* `POST /api/admin/users/toggle-block` — Alterna bloqueio/desbloqueio imediato do cliente.
* `POST /api/admin/users/renew` — Adiciona tempo (minutos, horas, dias ou meses) à validade do cliente.
* `POST /api/admin/users/delete` — Exclui cliente da tabela e do Supabase Auth.

---

## 4. Frontend Web Portal (`https://flowaki.lovable.app`)

O frontend é uma SPA moderna com design premium em Tailwind CSS e ícones Lucide.

### 4.1. Funcionalidades do Portal:
* **Autenticação:** Login e cadastro via Supabase Auth integrado.
* **Workspace Dashboard (`/`):** Exibe status da conexão, botão de lançamento direto do Flow, contagem de dispositivos e tempo restante em tempo real.
* **Painel Master de Usuários (`/users`):** Interface de administração para criar novos usuários, renovar planos, bloquear acessos e monitorar expirações.
* **Painel Master de Contas (`/accounts`):** Interface para cadastro e substituição fácil de cookies do Google Flow.
* **Painel da Extensão (`/extension`):** Instruções de download, instalação e verificação da extensão.

### 4.2. Bridge DOM Invisível (`#aki-auth-bridge`):
Elemento seguro inserido no `AppShell` para comunicação com a extensão:
```html
<div
  id="aki-auth-bridge"
  style="display: none;"
  data-logged-in="1"
  data-email="usuario@email.com"
/>
```
> **Nota de Segurança:** Nenhuma informação fictícia de saldo ou tempo é injetada no DOM; a extensão valida tudo via backend `/api/sync`.

---

## 5. Extensão de Navegador Aki Pro (Manifest V3)

A extensão gerencia a injeção em isolamento, intercepta requisições no Google Flow e aplica a interface corporativa.

### 5.1. Estrutura de Arquivos da Extensão:
```
flow-session-bridge/
├── manifest.json            # Configuração MV3, permissões e scripts
├── background.js           # Service Worker principal de sincronização
├── cookie-core.js          # Injeção e isolamento de cookies NextAuth
├── portal-bridge.js        # Monitor de login/logout em tempo real no portal
├── persistent_lock.js      # Overlay visual intransponível em caso de logout/expiração
├── watchdog-isolated.js    # Watchdog no mundo ISOLATED com pings e heartbeats
├── watchdog-main.js        # Watchdog no mundo MAIN com auto-logout se extensão cair
├── fake-credits.js         # Controlador de branding "Aki Flow" e ocultação de créditos
├── fake-models-main.js     # Interceptador de fetch/XHR para fixar Low Priority
├── protect.js              # Anti-tamper e bloqueio de extensões extratoras de cookies
├── integrity-guard.js      # Validador de integridade dos scripts em runtime
├── early-credits.css       # CSS de alta prioridade para ocultação visual
├── popup.html              # Interface do popup da extensão
├── popup.js                # Lógica de seleção por UUID e status do popup
├── popup.css               # Estilização visual dark neon do popup
├── logo.png                # Logo oficial Aki Pro / Aki Flow
└── icon*.png               # Ícones da extensão (16, 32, 48, 128px)
```

### 5.2. Mecanismos Principais da Extensão:

#### A. Injeção Segura de Cookies (`cookie-core.js`):
Injeta os cookies de autenticação do Google Flow com flags seguras:
* `__Host-next-auth.csrf-token` $\rightarrow$ `labs.google`, Path `/`, Secure, HttpOnly, SameSite Lax.
* `__Secure-next-auth.callback-url` $\rightarrow$ `labs.google`, Path `/`, Secure, SameSite Lax.
* `__Secure-next-auth.session-token` $\rightarrow$ `labs.google`, Path `/`, Secure, HttpOnly, SameSite Lax.

#### B. Controle de Modelos de Vídeo (`fake-models-main.js`):
* Intercepta requisições `fetch` e `XMLHttpRequest` no mundo `MAIN`.
* Substitui qualquer payload de modelo de vídeo por `veo_3_1_i2v_lite_low_priority`.
* Suprime botões de modelos pesados (`Omni Flash`, `Lite`, `Fast`, `Quality`).
* **Imagens 100% Liberadas:** Chamadas de geração de imagem (`imagen`, `gem_pix`, `nano_banana`, etc.) são repassadas sem nenhuma modificação.

#### C. Branding Corporativo & Ocultação de Créditos (`fake-credits.js` & `early-credits.css`):
* Oculta links para `flow_ai_credits_page`, `one.google.com/ai` e badges de "0 Créditos".
* Substitui o nome do usuário e avatar no cabeçalho e popover do Google Flow por **`Aki Flow`** com logo oficial.
* Sem sistema de créditos fictícios ou cálculos falsos no cliente.

#### D. Sistema Duplo de Watchdogs & Persistent Lock:
* **`watchdog-isolated.js` $\leftrightarrow$ `watchdog-main.js`:** Trocam heartbeats a cada 2 segundos. Se a extensão for desativada ou removida pelo usuário, o `watchdog-main.js` aciona instantaneamente `forceFlowLogout()`, invalidando o cookie e redirecionando a página.
* **`persistent_lock.js`:** Projeta uma tela escura de bloqueio com link para login caso o usuário esteja deslogado ou expirado, impedindo a visualização da tela do Flow.

---

## 6. Checklist de Segurança Implementado

- [x] **Zero Chaves Secretas no Cliente:** `.env` removido do repositório Git e chave Service Role restrita ao servidor.
- [x] **Identificação por UUID Estável:** Eliminação de dependência posicional C1/C2.
- [x] **Validação no Servidor:** Expiração (`expires_at`) e bloqueio (`is_active`) checados a cada requisição ao backend.
- [x] **HTTP 401/403 com Cookies Vazios:** Nenhuma credencial é entregue para usuários não autorizados ou expirados.
- [x] **Logout em Tempo Real:** Detecção de saída nas rotas `/login`, `/auth` e acionamento de limpeza completa no `chrome.storage.local`.
- [x] **Payload Higienizado:** Lista de slots não revela tokens, e-mails de contas Google ou dados de terceiros.
- [x] **Proteção Anti-Extratores:** `protect.js` detecta e bloqueia extensões como Cookie-Editor.

---

## 7. Instruções de Instalação e Teste

1. **Instalar a Extensão:**
   * Abra `chrome://extensions/` no Google Chrome.
   * Ative o **Modo do desenvolvedor** no canto superior direito.
   * Clique em **Carregar sem compactação** e selecione a pasta `c:\Users\w11\Downloads\flowdv\flow-session-bridge`.

2. **Acessar o Sistema:**
   * Acesse o portal oficial: `https://flowaki.lovable.app`.
   * Faça login com a conta de usuário ou administrador.
   * A extensão conectará automaticamente com o status **Connected** e tempo de validade real.
   * Clique em **Open Flow Workspace**: o Google Flow abrirá autenticado, exibindo **Aki Flow** e com modelos de vídeo operando em **Low Priority**.
