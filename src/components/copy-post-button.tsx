import { useEffect, useState } from "react";
import { Check, Copy, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { copyText } from "@/lib/clipboard";
import { isBlank } from "@/lib/post";

type CopyState = "idle" | "copied" | "failed";

const RESET_AFTER_MS = 2500;

const labels = {
  idle: { text: "Copy post", icon: Copy },
  copied: { text: "Copied", icon: Check },
  failed: { text: "Couldn’t copy", icon: TriangleAlert },
} satisfies Record<CopyState, unknown>;

const announcements: Record<CopyState, string> = {
  idle: "",
  copied: "Post copied to the clipboard.",
  failed: "The post could not be copied. Select the text and copy it by hand.",
};

export function CopyPostButton({ post }: { post: string }) {
  const [state, setState] = useState<CopyState>("idle");

  useEffect(() => {
    if (state === "idle") return;
    const timer = window.setTimeout(() => setState("idle"), RESET_AFTER_MS);
    return () => window.clearTimeout(timer);
  }, [state]);

  // A changed post has not been copied yet.
  useEffect(() => setState("idle"), [post]);

  const { text, icon: Icon } = labels[state];
  return (
    <>
      <Button
        size="sm"
        variant={state === "failed" ? "destructive" : "default"}
        disabled={isBlank(post)}
        onClick={async () => setState((await copyText(post)) ? "copied" : "failed")}
        className="h-9 min-w-[112px]"
      >
        <Icon className="size-3.5" aria-hidden="true" />
        {text}
      </Button>
      <span role="status" className="sr-only">
        {announcements[state]}
      </span>
    </>
  );
}
