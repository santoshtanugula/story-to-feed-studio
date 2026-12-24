import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { ArrowUpRight, Github, PenLine } from "lucide-react";
import { PostEditor } from "@/components/post-editor";
import { ChecksPanel } from "@/components/checks-panel";
import { FeedPreview } from "@/components/feed-preview";
import { OpeningPanel } from "@/components/opening-panel";
import { RulesPanel } from "@/components/rules-panel";
import { ThemeSwitch } from "@/components/theme-switch";
import { Button } from "@/components/ui/button";
import { VoicePanel } from "@/components/voice-panel";
import { useDraft } from "@/hooks/use-draft";
import { usePastPosts } from "@/hooks/use-past-posts";
import { useRules } from "@/hooks/use-rules";
import { useTheme } from "@/hooks/use-theme";
import { openingChecks } from "@/lib/opening";
import type { PreviewDevice } from "@/lib/post";
import { preflight } from "@/lib/preflight";
import { SITE_URL, socialImageMeta } from "@/lib/site";
import { compareVoice, learnVoice } from "@/lib/voice";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "LinkedIn Post Studio — Your story, your voice" },
      {
        name: "description",
        content:
          "A free, open-source space to write a LinkedIn post from your own story and preview it before posting.",
      },
      { property: "og:title", content: "LinkedIn Post Studio" },
      {
        property: "og:description",
        content:
          "Write posts from your own stories, in your own voice, and check them before you post.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      ...socialImageMeta(),
    ],
    links: [{ rel: "canonical", href: `${SITE_URL}/` }],
  }),
  component: PostStudio,
});

function PostStudio() {
  const { name, post, setName, setPost, clear } = useDraft();
  const { rules, setRules, reset } = useRules();
  const { choice, setChoice } = useTheme();
  const checks = useMemo(() => preflight(post, rules), [post, rules]);
  const past = usePastPosts();
  const profile = useMemo(() => learnVoice(past.posts), [past.posts]);
  const voice = useMemo(() => compareVoice(post, profile), [post, profile]);
  const [device, setDevice] = useState<PreviewDevice>("desktop");
  const opening = useMemo(() => openingChecks(post, device), [post, device]);

  return (
    <div className="min-h-screen">
      <header className="border-b bg-card">
        <div className="mx-auto flex max-w-[1160px] items-center gap-3 px-5 py-5 sm:px-8">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <PenLine className="size-5" aria-hidden="true" />
          </div>
          <span className="text-base font-semibold">LinkedIn Post Studio</span>
          <span className="ml-auto hidden items-center gap-2 text-xs text-muted-foreground sm:flex">
            <span className="size-1.5 rounded-full bg-success" />
            Free & open source
          </span>
          <ThemeSwitch choice={choice} onChange={setChoice} className="ml-auto sm:ml-3" />
        </div>
      </header>
      <main className="mx-auto max-w-[1160px] px-5 pb-10 pt-10 sm:px-8 sm:pt-12">
        <div className="mb-8 sm:mb-9">
          <h1 className="text-[30px] font-semibold leading-tight">LinkedIn Post Studio</h1>
          <p className="mt-3 max-w-[720px] text-sm leading-6 text-muted-foreground sm:text-base">
            Write posts from your own stories, in your own voice, and check them before you post.
          </p>
        </div>
        <div className="grid items-start gap-6 lg:grid-cols-[1.15fr_1fr] lg:gap-7">
          <div className="min-w-0 space-y-5">
            <PostEditor
              name={name}
              post={post}
              onNameChange={setName}
              onPostChange={setPost}
              onClear={clear}
            />
            <ChecksPanel checks={checks} />
            <VoicePanel
              posts={past.posts}
              saved={past.saved}
              profile={profile}
              checks={voice}
              rules={rules}
              onRulesChange={setRules}
              onAdd={past.add}
              onRemove={past.remove}
              onClear={past.clear}
            />
            <RulesPanel rules={rules} onChange={setRules} onReset={reset} />
          </div>
          <div className="min-w-0 space-y-5">
            <FeedPreview
              name={name}
              post={post}
              rules={rules}
              device={device}
              onDeviceChange={setDevice}
            />
            <OpeningPanel checks={opening} device={device} />
          </div>
        </div>
        <footer className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t pt-5 text-xs text-muted-foreground">
          <span>Open source · MIT licence</span>
          <Button
            variant="link"
            size="sm"
            asChild
            className="h-9 px-0 text-xs text-muted-foreground"
          >
            <a
              href="https://github.com/santoshtanugula/story-to-feed-studio"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="View the source on GitHub"
            >
              <Github className="size-3.5" />
              View on GitHub
              <ArrowUpRight className="size-3.5" />
            </a>
          </Button>
        </footer>
      </main>
    </div>
  );
}
