import { CircleCheck, CircleAlert, ShieldCheck } from "lucide-react";

export type CheckStatus = "ready" | "review" | "fix";

const statuses = {
  ready: { label: "Ready to post", className: "bg-success-soft text-success", icon: CircleCheck },
  review: {
    label: "Worth a second look",
    className: "bg-warning-soft text-warning",
    icon: CircleAlert,
  },
  fix: {
    label: "Fix before posting",
    className: "bg-danger-soft text-destructive",
    icon: CircleAlert,
  },
};

export function ChecksPanel({ status = "review" }: { status?: CheckStatus }) {
  const summary = statuses[status];
  const Icon = summary.icon;
  return (
    <section aria-labelledby="checks-heading" className="studio-card">
      <div className="flex flex-wrap items-center gap-3 px-5 pt-5 sm:px-6">
        <ShieldCheck className="size-[18px] text-primary" aria-hidden="true" />
        <h2 id="checks-heading" className="text-base font-semibold">
          Checks
        </h2>
        <span
          className={`ml-auto inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${summary.className}`}
        >
          <Icon className="size-3.5" aria-hidden="true" />
          {summary.label}
        </span>
      </div>
      <div className="px-5 pb-5 pt-4 sm:px-6">
        <span className="text-xs text-muted-foreground">Checks coming soon</span>
        <ul aria-label="Post checks" />
      </div>
    </section>
  );
}
