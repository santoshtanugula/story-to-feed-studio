import { CircleAlert, CircleCheck, CircleX, ShieldCheck } from "lucide-react";
import { overall, type Check, type CheckStatus } from "@/lib/preflight";

const summaries = {
  pass: { label: "Ready to post", className: "bg-success-soft text-success", icon: CircleCheck },
  warn: {
    label: "Worth a second look",
    className: "bg-warning-soft text-warning",
    icon: CircleAlert,
  },
  fail: {
    label: "Fix before posting",
    className: "bg-danger-soft text-destructive",
    icon: CircleX,
  },
} satisfies Record<CheckStatus, unknown>;

const rowColour: Record<CheckStatus, string> = {
  pass: "text-success",
  warn: "text-warning",
  fail: "text-destructive",
};

const statusWord: Record<CheckStatus, string> = {
  pass: "Passed",
  warn: "Check",
  fail: "Fix",
};

export function ChecksPanel({ checks }: { checks: Check[] }) {
  const summary = checks.length ? summaries[overall(checks)] : null;
  const SummaryIcon = summary?.icon;
  return (
    <section aria-labelledby="checks-heading" className="studio-card">
      <div className="flex flex-wrap items-center gap-3 px-5 pt-5 sm:px-6">
        <ShieldCheck className="size-[18px] text-primary" aria-hidden="true" />
        <h2 id="checks-heading" className="text-base font-semibold">
          Checks
        </h2>
        {summary && SummaryIcon && (
          <span
            role="status"
            className={`ml-auto inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${summary.className}`}
          >
            <SummaryIcon className="size-3.5" aria-hidden="true" />
            {summary.label}
          </span>
        )}
      </div>
      <div className="px-5 pb-5 pt-4 sm:px-6">
        {checks.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            Start writing and your post is checked as you type.
          </p>
        ) : (
          <ul aria-label="Post checks" className="space-y-2.5">
            {checks.map((check) => {
              const Icon = summaries[check.status].icon;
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
        )}
      </div>
    </section>
  );
}
