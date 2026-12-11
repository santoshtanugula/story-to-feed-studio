import { CircleAlert, CircleCheck, CircleX } from "lucide-react";
import type { Check, CheckStatus } from "@/lib/preflight";

const icons = { pass: CircleCheck, warn: CircleAlert, fail: CircleX } satisfies Record<
  CheckStatus,
  unknown
>;

const rowColour: Record<CheckStatus, string> = {
  pass: "text-success",
  warn: "text-warning",
  fail: "text-destructive",
};

/** Read out with each row, since colour and icon alone do not reach a screen reader. */
const statusWord: Record<CheckStatus, string> = {
  pass: "Passed",
  warn: "Check",
  fail: "Fix",
};

export function CheckList({ checks, label }: { checks: Check[]; label: string }) {
  return (
    <ul aria-label={label} className="space-y-2.5">
      {checks.map((check) => {
        const Icon = icons[check.status];
        return (
          <li key={check.id} className="flex gap-2.5 text-sm leading-5">
            <Icon
              className={`mt-0.5 size-4 shrink-0 ${rowColour[check.status]}`}
              aria-hidden="true"
            />
            <span className="min-w-0 break-words">
              <span className="sr-only">{statusWord[check.status]}: </span>
              <span className="font-medium">{check.label}</span>
              {check.detail && <span className="text-muted-foreground"> {check.detail}</span>}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
