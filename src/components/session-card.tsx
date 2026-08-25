import { CheckCircle2, CircleDashed, CircleSlash, Pencil, RefreshCw, Trash2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { STATUS_LABEL, type SessionStatus, type SessionSummary } from "@/lib/automation-types";
import { cn } from "@/lib/utils";

const STATUS_META: Record<SessionStatus, { icon: typeof CheckCircle2; className: string }> = {
  active: { icon: CheckCircle2, className: "border-primary/40 bg-primary/10 text-primary" },
  expired: {
    icon: CircleSlash,
    className: "border-destructive/40 bg-destructive/10 text-destructive",
  },
  unknown: { icon: CircleDashed, className: "border-border bg-muted text-muted-foreground" },
};

function formatTimestamp(value: string | null): string {
  if (!value) return "nunca";
  return new Date(value).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
}

export type SessionCardProps = {
  session: SessionSummary;
  validating: boolean;
  onEdit: (session: SessionSummary) => void;
  onValidate: (session: SessionSummary) => void;
  onDelete: (session: SessionSummary) => void;
};

export function SessionCard({
  session,
  validating,
  onEdit,
  onValidate,
  onDelete,
}: SessionCardProps) {
  const meta = STATUS_META[session.status];
  const StatusIcon = meta.icon;

  const cookies = [
    { label: "csrf-token", present: session.hasCsrfToken },
    { label: "callback-url", present: session.hasCallbackUrl },
    { label: "session-token", present: session.hasSessionToken },
  ];

  return (
    <Card className="flex flex-col gap-4 border-border/70 bg-card/60">
      <CardHeader className="flex flex-row items-start justify-between gap-3">
        <div className="min-w-0">
          <CardTitle className="font-display truncate text-base">{session.accountName}</CardTitle>
          <p className="mt-1 truncate font-mono text-[11px] text-muted-foreground">
            {session.targetUrl || "URL alvo não definida"}
          </p>
        </div>
        <Badge variant="outline" className={cn("shrink-0 gap-1.5", meta.className)}>
          <StatusIcon className="size-3.5" aria-hidden />
          {STATUS_LABEL[session.status]}
        </Badge>
      </CardHeader>

      <CardContent className="space-y-3">
        <div className="flex flex-wrap gap-1.5">
          {cookies.map(({ label, present }) => (
            <span
              key={label}
              className={cn(
                "rounded border px-1.5 py-0.5 font-mono text-[10px]",
                present
                  ? "border-primary/30 bg-primary/10 text-primary"
                  : "border-border bg-muted/40 text-muted-foreground line-through",
              )}
            >
              {label}
            </span>
          ))}
        </div>
        <dl className="grid grid-cols-2 gap-2 text-xs">
          <div>
            <dt className="text-muted-foreground">Última checagem</dt>
            <dd className="mt-0.5 text-foreground">{formatTimestamp(session.lastCheckedAt)}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Fingerprint</dt>
            <dd className="mt-0.5 font-mono text-foreground">
              {session.sessionTokenFingerprint ?? "—"}
            </dd>
          </div>
        </dl>
      </CardContent>

      <CardFooter className="mt-auto flex flex-wrap gap-2">
        <Button
          size="sm"
          variant="secondary"
          onClick={() => onValidate(session)}
          disabled={validating}
        >
          <RefreshCw className={cn("size-3.5", validating && "animate-spin")} aria-hidden />
          Validar
        </Button>
        <Button
          size="sm"
          className="bg-emerald-600 hover:bg-emerald-700 text-white font-medium"
          onClick={() => {
            window.postMessage({ type: "FLOWAKI_LAUNCH_FLOW" }, "*");
            setTimeout(() => {
              window.open("https://labs.google/fx/tools/flow", "_blank");
            }, 300);
          }}
        >
          Abrir Flow
        </Button>
        <Button size="sm" variant="ghost" onClick={() => onEdit(session)}>
          <Pencil className="size-3.5" aria-hidden />
          Cookies
        </Button>
        <Button
          size="sm"
          variant="ghost"
          className="text-destructive hover:text-destructive"
          onClick={() => onDelete(session)}
        >
          <Trash2 className="size-3.5" aria-hidden />
          Remover
        </Button>
      </CardFooter>
    </Card>
  );
}
