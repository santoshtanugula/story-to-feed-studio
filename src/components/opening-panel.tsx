import { TextSelect } from "lucide-react";
import { CheckList } from "@/components/check-list";
import type { Check } from "@/lib/preflight";

export function OpeningPanel({ checks }: { checks: Check[] }) {
  const passed = checks.filter((check) => check.status === "pass").length;
  return (
    <section aria-labelledby="opening-heading" className="studio-card">
      <div className="flex flex-wrap items-center gap-3 px-5 pt-5 sm:px-6">
        <TextSelect className="size-[18px] text-primary" aria-hidden="true" />
        <h2 id="opening-heading" className="text-base font-semibold">
          Opening lines
        </h2>
        {checks.length > 0 && (
          <span role="status" className="ml-auto text-xs tabular-nums text-muted-foreground">
            {passed} of {checks.length} in place
          </span>
        )}
      </div>
      <div className="px-5 pb-5 pt-4 sm:px-6">
        {checks.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            Most readers only see what comes before “see more”. Those lines are checked here.
          </p>
        ) : (
          <CheckList checks={checks} label="Opening checks" />
        )}
      </div>
    </section>
  );
}
