import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { SessionSummary, SessionUpsertInput } from "@/lib/automation-types";

export type SessionDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** `null` means "create a new account". */
  session: SessionSummary | null;
  saving: boolean;
  onSubmit: (input: SessionUpsertInput) => void;
};

type FormState = {
  accountName: string;
  targetUrl: string;
  csrfToken: string;
  callbackUrl: string;
  sessionToken: string;
};

const EMPTY_FORM: FormState = {
  accountName: "",
  targetUrl: "",
  csrfToken: "",
  callbackUrl: "",
  sessionToken: "",
};

const COOKIE_FIELDS = [
  {
    key: "csrfToken",
    cookie: "__Host-next-auth.csrf-token",
    hint: "Formato token|hash. O backend envia a primeira metade em x-csrf-token.",
  },
  {
    key: "callbackUrl",
    cookie: "__Secure-next-auth.callback-url",
    hint: "URL de callback registrada pela sessão.",
  },
  {
    key: "sessionToken",
    cookie: "__Secure-next-auth.session-token",
    hint: "JWE longo da sessão. É o cookie que expira primeiro.",
  },
] as const;

export function SessionDialog({
  open,
  onOpenChange,
  session,
  saving,
  onSubmit,
}: SessionDialogProps) {
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const isEditing = session !== null;

  // Cookie values are never sent to the browser, so editing always starts with
  // blank cookie fields — blank means "keep whatever is stored".
  useEffect(() => {
    if (!open) return;
    setForm({
      ...EMPTY_FORM,
      accountName: session?.accountName ?? "",
      targetUrl: session?.targetUrl ?? "",
    });
  }, [open, session]);

  const update = (key: keyof FormState) => (value: string) =>
    setForm((previous) => ({ ...previous, [key]: value }));

  const handleSubmit = () => {
    onSubmit({
      ...(session ? { id: session.id } : {}),
      accountName: form.accountName.trim(),
      targetUrl: form.targetUrl.trim(),
      // Only send cookies the user actually typed.
      ...(form.csrfToken.trim() ? { csrfToken: form.csrfToken } : {}),
      ...(form.callbackUrl.trim() ? { callbackUrl: form.callbackUrl } : {}),
      ...(form.sessionToken.trim() ? { sessionToken: form.sessionToken } : {}),
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-display">
            {isEditing ? `Editar ${session.accountName}` : "Nova conta"}
          </DialogTitle>
          <DialogDescription>
            Cole os cookies capturados no DevTools. Eles são gravados no backend e nunca voltam
            para o navegador.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 py-1">
          <div className="grid gap-2">
            <Label htmlFor="accountName">Nome da conta</Label>
            <Input
              id="accountName"
              value={form.accountName}
              onChange={(event) => update("accountName")(event.target.value)}
              placeholder="Conta 01"
              autoComplete="off"
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="targetUrl">URL alvo (validação / automação)</Label>
            <Input
              id="targetUrl"
              value={form.targetUrl}
              onChange={(event) => update("targetUrl")(event.target.value)}
              placeholder="https://labs.google/fx/api/auth/session"
              autoComplete="off"
              className="font-mono text-xs"
            />
          </div>

          <div className="my-2 border-y border-border py-4">
            <div className="grid gap-2">
              <Label htmlFor="jsonImport" className="text-cyan-400 font-semibold flex items-center gap-2">
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                  <polyline points="7 10 12 15 17 10" />
                  <line x1="12" y1="15" x2="12" y2="3" />
                </svg>
                Importar JSON de Cookies (Rápido)
              </Label>
              <Textarea
                id="jsonImport"
                onChange={(event) => {
                  const val = event.target.value;
                  if (!val || !val.trim()) return;

                  let csrfToken = "";
                  let callbackUrl = "";
                  let sessionToken = "";

                  // 1. Tenta parsear como JSON
                  try {
                    const parsed = JSON.parse(val);
                    const list = Array.isArray(parsed) ? parsed : [parsed];
                    list.forEach((c: any) => {
                      const name = String(c.name || c.key || "").toLowerCase();
                      const v = String(c.value || c.val || "").trim();
                      if (name.includes("csrf")) csrfToken = v;
                      if (name.includes("callback")) callbackUrl = v;
                      if (name.includes("session")) sessionToken = v;
                    });
                  } catch (_e) {}

                  // 2. Fallback para chave=valor (Set-Cookie / Header)
                  if (!csrfToken && !sessionToken) {
                    const parts = val.split(/;|\n/);
                    parts.forEach((p) => {
                      const eqIdx = p.indexOf("=");
                      if (eqIdx > 0) {
                        const name = p.slice(0, eqIdx).trim().toLowerCase();
                        const v = p.slice(eqIdx + 1).trim();
                        if (name.includes("csrf")) csrfToken = v;
                        if (name.includes("callback")) callbackUrl = v;
                        if (name.includes("session")) sessionToken = v;
                      }
                    });
                  }

                  if (csrfToken || callbackUrl || sessionToken) {
                    setForm((prev) => ({
                      ...prev,
                      ...(csrfToken ? { csrfToken } : {}),
                      ...(callbackUrl ? { callbackUrl } : {}),
                      ...(sessionToken ? { sessionToken } : {}),
                    }));
                    toast.success("Cookies extraídos e preenchidos automaticamente!");
                    event.target.value = "";
                  }
                }}
                rows={3}
                placeholder="Cole aqui o JSON exportado (EditThisCookie/DevTools) ou os cookies brutos..."
                className="resize-y font-mono text-xs bg-cyan-950/20 border-cyan-500/30 focus:border-cyan-500/60"
                spellCheck={false}
              />
              <p className="text-[11px] text-muted-foreground">
                Cole o array de cookies JSON. Os campos abaixo serão preenchidos automaticamente.
              </p>
            </div>
          </div>

          {COOKIE_FIELDS.map(({ key, cookie, hint }) => (
            <div key={key} className="grid gap-2">
              <Label htmlFor={key} className="font-mono text-[11px] break-all">
                {cookie}
              </Label>
              <Textarea
                id={key}
                value={form[key]}
                onChange={(event) => update(key)(event.target.value)}
                rows={key === "sessionToken" ? 4 : 2}
                placeholder={isEditing ? "Deixe vazio para manter o valor atual" : "Cole aqui"}
                className="resize-y font-mono text-xs"
                spellCheck={false}
              />
              <p className="text-[11px] text-muted-foreground">{hint}</p>
            </div>
          ))}
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button onClick={handleSubmit} disabled={saving || form.accountName.trim().length === 0}>
            {saving ? "Salvando…" : isEditing ? "Atualizar cookies" : "Criar conta"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
