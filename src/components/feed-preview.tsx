import { useEffect, useState } from "react";
import { Globe2, ThumbsUp, MessageSquare, Repeat2, Send, Eye } from "lucide-react";
import { Button } from "@/components/ui/button";
import { splitFlagged, type FlagKind } from "@/lib/highlight";
import { getInitial, getPostPreview, isBlank } from "@/lib/post";
import type { WritingRules } from "@/lib/rules";

const flagStyle: Record<FlagKind, { className: string; note: string }> = {
  avoid: {
    className: "bg-warning-soft decoration-warning decoration-dotted",
    note: "a phrase you avoid",
  },
  name: {
    className: "bg-danger-soft decoration-destructive decoration-wavy",
    note: "a name you never mention",
  },
};

/** The post with avoided phrases and never-mention names marked where they appear. */
function FlaggedText({ text, rules }: { text: string; rules: WritingRules }) {
  return (
    <>
      {splitFlagged(text, rules).map((segment, index) => {
        if (!segment.kind) return <span key={index}>{segment.text}</span>;
        const { className, note } = flagStyle[segment.kind];
        return (
          <mark
            key={index}
            title={`“${segment.label}” is ${note}`}
            className={`rounded-sm px-0.5 text-inherit underline underline-offset-2 ${className}`}
          >
            {segment.text}
            <span className="sr-only"> ({note})</span>
          </mark>
        );
      })}
    </>
  );
}

type FeedPreviewProps = { name: string; post: string; rules: WritingRules };

export function FeedPreview({ name, post, rules }: FeedPreviewProps) {
  const [expanded, setExpanded] = useState(false);
  const preview = getPostPreview(post);
  const displayName = name.trim() || "Your name";

  // A post short enough to show in full has nothing to expand, so the next
  // long post starts collapsed, as it would in the feed.
  useEffect(() => {
    if (!preview.truncated) setExpanded(false);
  }, [preview.truncated]);

  return (
    <section aria-labelledby="preview-heading" className="studio-card overflow-hidden">
      <div className="card-heading">
        <Eye className="size-[18px] text-primary" aria-hidden="true" />
        <h2 id="preview-heading" className="text-base font-semibold">
          Feed preview
        </h2>
        <span className="ml-auto flex items-center gap-1.5 text-xs text-muted-foreground">
          <span className="size-1.5 rounded-full bg-success" />
          Live
        </span>
      </div>
      <article aria-label="LinkedIn post preview" className="px-5 pt-6 sm:px-6">
        <div className="flex items-center gap-3">
          <div
            className="flex size-12 shrink-0 items-center justify-center rounded-full bg-avatar text-xl font-semibold text-primary"
            aria-label={`${displayName} avatar`}
          >
            {getInitial(name)}
          </div>
          <div className="min-w-0">
            <p className="break-words text-sm font-semibold">{displayName}</p>
            <div className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
              <span>Just now</span>
              <span aria-hidden="true">·</span>
              <Globe2 className="size-3" aria-label="Public post" />
            </div>
          </div>
        </div>
        <div className="min-h-[195px] pb-6 pt-5">
          {!isBlank(post) ? (
            <>
              <p
                id="preview-text"
                className="whitespace-pre-wrap break-words text-sm leading-[1.75]"
              >
                <FlaggedText text={expanded ? post : preview.text} rules={rules} />
              </p>
              {preview.truncated && (
                <Button
                  variant="link"
                  className="h-auto min-h-8 px-0 py-1 text-sm font-normal text-muted-foreground"
                  aria-expanded={expanded}
                  aria-controls="preview-text"
                  onClick={() => setExpanded(!expanded)}
                >
                  {expanded ? "see less" : "… see more"}
                </Button>
              )}
            </>
          ) : (
            <p className="whitespace-pre-line text-sm leading-7 text-muted-foreground">
              Your story starts here.
            </p>
          )}
        </div>
        <div
          aria-hidden="true"
          className="flex items-center gap-1.5 border-t py-3 text-xs text-muted-foreground"
        >
          <span className="flex size-4 items-center justify-center rounded-full bg-primary text-primary-foreground">
            <ThumbsUp className="size-2.5" />
          </span>
          <span>Be the first to react</span>
        </div>
      </article>
      <div
        aria-hidden="true"
        className="grid grid-cols-4 border-t px-3 py-4 text-xs font-medium text-muted-foreground"
      >
        {[
          { icon: ThumbsUp, label: "Like" },
          { icon: MessageSquare, label: "Comment" },
          { icon: Repeat2, label: "Repost" },
          { icon: Send, label: "Send" },
        ].map(({ icon: Icon, label }) => (
          <span
            key={label}
            className="flex flex-col items-center gap-2 sm:flex-row sm:justify-center"
          >
            <Icon className="size-[18px]" />
            {label}
          </span>
        ))}
      </div>
    </section>
  );
}
