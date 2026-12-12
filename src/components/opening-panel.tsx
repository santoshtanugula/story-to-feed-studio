import { TextSelect } from "lucide-react";
import { CheckList } from "@/components/check-list";
import type { PreviewDevice } from "@/lib/post";
import type { Check } from "@/lib/preflight";

const screenName: Record<PreviewDevice, string> = { desktop: "desktop", phone: "a phone" };

type OpeningPanelProps = {
  checks: Check[];
  /** The screen whose visible part was checked. */
  device: PreviewDevice;
};

export function OpeningPanel({ checks, device }: OpeningPanelProps) {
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
            {passed} of {checks.length} in place on {screenName[device]}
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
