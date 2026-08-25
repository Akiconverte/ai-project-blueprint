import { CheckCircle2, Info, XCircle } from "lucide-react";

import { ScrollArea } from "@/components/ui/scroll-area";
import type { LogEntry } from "@/lib/automation-types";
import { cn } from "@/lib/utils";

const LEVEL_META: Record<
  LogEntry["level"],
  { icon: typeof Info; className: string; label: string }
> = {
  success: {
    icon: CheckCircle2,
    className: "text-primary",
    label: "OK",
  },
  error: {
    icon: XCircle,
    className: "text-destructive",
    label: "ERR",
  },
  info: {
    icon: Info,
    className: "text-muted-foreground",
    label: "INFO",
  },
};

export function LogPanel({ entries }: { entries: LogEntry[] }) {
  if (entries.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center rounded-lg border border-dashed border-border bg-muted/30 text-xs text-muted-foreground">
        Nenhuma requisição registrada ainda.
      </div>
    );
  }

  return (
    <ScrollArea className="h-[420px] rounded-lg border border-border bg-card/40">
      <ol className="divide-y divide-border">
        {entries.map((entry) => {
          const meta = LEVEL_META[entry.level];
          const Icon = meta.icon;
          return (
            <li key={entry.id} className="flex gap-3 px-4 py-3">
              <Icon className={cn("mt-0.5 size-4 shrink-0", meta.className)} aria-hidden />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className={cn("font-mono font-semibold", meta.className)}>
                    {meta.label}
                  </span>
                  <span className="font-medium text-foreground">{entry.accountName || "—"}</span>
                  <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                    {entry.action}
                  </span>
                  {entry.statusCode != null ? (
                    <span className="font-mono text-[10px] text-muted-foreground">
                      HTTP {entry.statusCode}
                    </span>
                  ) : null}
                  {entry.durationMs != null ? (
                    <span className="font-mono text-[10px] text-muted-foreground">
                      {entry.durationMs}ms
                    </span>
                  ) : null}
                  <span className="ml-auto font-mono text-[10px] text-muted-foreground">
                    {new Date(entry.createdAt).toLocaleTimeString("pt-BR")}
                  </span>
                </div>
                <p className="mt-1 line-clamp-3 font-mono text-[11px] break-all text-muted-foreground">
                  {entry.message}
                </p>
              </div>
            </li>
          );
        })}
      </ol>
    </ScrollArea>
  );
}
