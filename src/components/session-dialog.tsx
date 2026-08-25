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
