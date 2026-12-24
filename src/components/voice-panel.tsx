import { useId, useRef, useState, type ChangeEvent } from "react";
import { AudioLines, ChevronDown, Plus, Trash2, Upload, X } from "lucide-react";
import { CheckList } from "@/components/check-list";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { readFileText } from "@/lib/files";
import { addPosts, MAX_CSV_BYTES, MAX_POSTS, readShares, splitPasted } from "@/lib/past-posts";
import type { Check } from "@/lib/preflight";
import { addAvoidPhrase, describeRules, removeAvoidPhrase, type WritingRules } from "@/lib/rules";
import {
  applySuggested,
  matchesSuggested,
  MIN_DRAFT_WORDS,
  MIN_POSTS,
  type VoiceProfile,
} from "@/lib/voice";

type VoicePanelProps = {
  posts: string[];
  saved: boolean;
  profile: VoiceProfile | null;
  checks: Check[];
  rules: WritingRules;
  onRulesChange: (update: (current: WritingRules) => WritingRules) => void;
  onAdd: (posts: string[]) => void;
  onRemove: (post: string) => void;
  onClear: () => void;
};

type Message = { tone: "ok" | "error"; text: string };
const howMany = (n: number) => `${n} ${n === 1 ? "post" : "posts"}`;

export function VoicePanel(props: VoicePanelProps) {
  const { posts, saved, profile, checks } = props;
  const [open, setOpen] = useState(false);
  const id = useId();
  const different = checks.filter((check) => check.status === "warn").length;

  return (
    <Collapsible asChild open={open} onOpenChange={setOpen}>
      <section aria-labelledby={`${id}-heading`} className="studio-card">
        <div className="flex flex-wrap items-center gap-3 px-5 pt-5 sm:px-6">
          <AudioLines className="size-[18px] text-primary" aria-hidden="true" />
          <h2 id={`${id}-heading`} className="text-base font-semibold">
            Your voice
          </h2>
          {checks.length > 0 && (
            <span
              role="status"
              className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${
                different ? "bg-warning-soft text-warning" : "bg-success-soft text-success"
              }`}
            >
              {different
                ? `${different} of ${checks.length} unlike your past posts`
                : "Like your past posts"}
            </span>
          )}
          <CollapsibleTrigger asChild>
            <Button
              variant="ghost"
              size="sm"
              className="ml-auto h-9 px-2 text-xs text-muted-foreground"
            >
              {open ? "Hide past posts" : posts.length ? "Past posts" : "Add past posts"}
              <ChevronDown
                className={`size-3.5 transition-transform ${open ? "rotate-180" : ""}`}
                aria-hidden="true"
              />
            </Button>
          </CollapsibleTrigger>
        </div>
        <div className="px-5 pb-5 pt-4 sm:px-6">
          {checks.length > 0 ? (
            <CheckList checks={checks} label="Your voice, compared" />
          ) : (
            <p className="text-xs leading-5 text-muted-foreground">
              {profile
                ? `Learned from ${howMany(profile.posts)}. Your draft is compared once it has ${MIN_DRAFT_WORDS} words.`
                : posts.length
                  ? `${howMany(posts.length)} added. Add ${MIN_POSTS - posts.length} more to see your habits.`
                  : `Add ${MIN_POSTS} or more posts you wrote. Your draft is then compared with how you usually write.`}
            </p>
          )}
        </div>
        <CollapsibleContent>
          <div className="space-y-6 border-t px-5 py-5 sm:px-6">
            <AddPosts posts={posts} onAdd={props.onAdd} />
            {!saved && (
              <p role="status" className="text-xs leading-5 text-warning">
                This browser would not store your posts, so they are gone when you close the page.
              </p>
            )}
            {profile && <Learned {...props} profile={profile} />}
            {posts.length > 0 && <PostList {...props} />}
          </div>
        </CollapsibleContent>
      </section>
    </Collapsible>
  );
}

function AddPosts({ posts, onAdd }: Pick<VoicePanelProps, "posts" | "onAdd">) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [text, setText] = useState("");
  const [message, setMessage] = useState<Message | null>(null);

  const add = (found: string[]) => {
    const next = addPosts(posts, found);
    const known = new Set(posts);
    const added = next.filter((post) => !known.has(post)).length;
    onAdd(found);
    setMessage(
      added
        ? {
            tone: "ok",
            text: `${howMany(added)} added.${next.length === MAX_POSTS ? ` The newest ${MAX_POSTS} are kept.` : ""}`,
          }
        : { tone: "error", text: "Nothing new was added." },
    );
    return added > 0;
  };

  const read = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    // Cleared so that choosing the same file again is still a change.
    event.target.value = "";
    if (!file) return;
    if (file.size > MAX_CSV_BYTES) {
      setMessage({ tone: "error", text: "That file is too large to be a list of posts." });
      return;
    }
    try {
      const result = readShares(await readFileText(file));
      if (result.ok) add(result.posts);
      else setMessage({ tone: "error", text: result.reason });
    } catch {
      setMessage({ tone: "error", text: "That file could not be read." });
    }
  };

  return (
    <div>
      <Label htmlFor={id}>Posts you wrote</Label>
      <p id={`${id}-hint`} className="mt-1 text-xs leading-5 text-muted-foreground">
        Paste one, or several with a line of <code className="mx-0.5">---</code> between them. They
        stay in this browser.
      </p>
      <Textarea
        id={id}
        value={text}
        onChange={(event) => setText(event.target.value)}
        aria-describedby={`${id}-hint`}
        className="mt-3 min-h-[110px] resize-y bg-card text-sm leading-6 shadow-none"
      />
      <div className="mt-3 flex flex-wrap gap-2">
        <Button
          variant="outline"
          size="sm"
          className="h-9 text-xs"
          disabled={!text.trim()}
          onClick={() => add(splitPasted(text)) && setText("")}
        >
          <Plus className="size-3.5" aria-hidden="true" />
          Add
        </Button>
        <Button
          variant="outline"
          size="sm"
          className="h-9 text-xs"
          onClick={() => input.current?.click()}
        >
          <Upload className="size-3.5" aria-hidden="true" />
          Add from LinkedIn’s file
        </Button>
        <input
          ref={input}
          type="file"
          accept=".csv,text/csv"
          aria-label="Shares.csv from LinkedIn"
          className="sr-only"
          tabIndex={-1}
          onChange={read}
        />
      </div>
      <p className="mt-2 text-xs leading-5 text-muted-foreground">
        For all of them at once: on LinkedIn, ask for a copy of your data in Settings, then choose
        Shares.csv from the download.
      </p>
      <p
        role="status"
        className={`mt-1 min-h-5 text-xs leading-5 ${
          message?.tone === "error" ? "text-destructive" : "text-muted-foreground"
        }`}
      >
        {message?.text}
      </p>
    </div>
  );
}

function Learned({ profile, rules, onRulesChange }: VoicePanelProps & { profile: VoiceProfile }) {
  const inUse = matchesSuggested(rules, profile);
  const avoided = (text: string) =>
    rules.avoid.some((phrase) => phrase.text.toLowerCase() === text.toLowerCase());
  return (
    <>
      <div>
        <p className="text-sm font-medium">Rules your posts already follow</p>
        <p className="mt-1 text-xs leading-5 text-muted-foreground">
          {describeRules({ ...profile.suggested, avoid: [], neverMention: [] })
            .slice(0, 4)
            .join(" · ")}
        </p>
        <Button
          variant="outline"
          size="sm"
          className="mt-3 h-9 text-xs"
          disabled={inUse}
          onClick={() => onRulesChange((current) => applySuggested(current, profile))}
        >
          {inUse ? "In your writing rules" : "Use as my writing rules"}
        </Button>
      </div>
      {profile.phrases.length > 0 && (
        <div>
          <p className="text-sm font-medium">Phrases you use again and again</p>
          <p className="mt-1 text-xs leading-5 text-muted-foreground">
            Tired of one? Avoid it, and your checks point it out.
          </p>
          <ul aria-label="Phrases you use again" className="mt-3 space-y-2">
            {profile.phrases.map((phrase) => {
              const off = avoided(phrase.text);
              return (
                <li key={phrase.text} className="flex items-center gap-3 text-xs">
                  <span className="min-w-0 break-words">
                    “{phrase.text}”{" "}
                    <span className="text-muted-foreground">in {howMany(phrase.posts)}</span>
                  </span>
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-pressed={off}
                    aria-label={`Avoid ${phrase.text}`}
                    className="ml-auto h-8 shrink-0 px-2 text-xs"
                    onClick={() =>
                      onRulesChange((current) =>
                        off
                          ? removeAvoidPhrase(current, phrase.text)
                          : addAvoidPhrase(current, phrase.text),
                      )
                    }
                  >
                    {off ? "Avoided" : "Avoid"}
                  </Button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </>
  );
}

/** Posts listed before "Show all": enough to recognise them, short enough for a phone. */
const SHOWN = 5;

function PostList({ posts, onRemove, onClear }: VoicePanelProps) {
  const [all, setAll] = useState(false);
  return (
    <div>
      <p className="text-sm font-medium">{howMany(posts.length)} added</p>
      <ul aria-label="Past posts" className="mt-2 divide-y">
        {(all ? posts : posts.slice(0, SHOWN)).map((post) => {
          const start = post.split("\n")[0] ?? "";
          return (
            <li key={post} className="flex items-center gap-2 py-1 text-xs">
              <span className="min-w-0 flex-1 truncate text-muted-foreground">{start}</span>
              <button
                type="button"
                onClick={() => onRemove(post)}
                aria-label={`Remove post: ${start.slice(0, 60)}`}
                className="flex size-8 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
              >
                <X className="size-3.5" aria-hidden="true" />
              </button>
            </li>
          );
        })}
      </ul>
      <div className="mt-2 flex flex-wrap gap-2">
        {posts.length > SHOWN && (
          <Button
            variant="ghost"
            size="sm"
            className="h-9 px-2 text-xs"
            onClick={() => setAll(!all)}
          >
            {all ? "Show fewer" : `Show all ${posts.length}`}
          </Button>
        )}
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="ghost" size="sm" className="h-9 px-2 text-xs text-muted-foreground">
              <Trash2 className="size-3.5" aria-hidden="true" />
              Remove all
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Remove your past posts?</AlertDialogTitle>
              <AlertDialogDescription>
                {howMany(posts.length)} and what was learned from them are removed from this
                browser. Your writing rules stay as they are. This cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Keep them</AlertDialogCancel>
              <AlertDialogAction onClick={onClear}>Remove all</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
  );
}
