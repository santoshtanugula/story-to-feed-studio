import { PenLine, Trash2 } from "lucide-react";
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
import { CopyPostButton } from "@/components/copy-post-button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { getCharacterCount, getOverBy, isBlank, POST_LIMIT } from "@/lib/post";

type PostEditorProps = {
  name: string;
  post: string;
  onNameChange: (name: string) => void;
  onPostChange: (post: string) => void;
  onClear: () => void;
};

export function PostEditor({ name, post, onNameChange, onPostChange, onClear }: PostEditorProps) {
  const overBy = getOverBy(post);
  const overLimit = overBy > 0;
  const hasDraft = !isBlank(name) || !isBlank(post);
  return (
    <section aria-labelledby="editor-heading" className="studio-card">
      <div className="card-heading">
        <PenLine className="size-[18px] text-primary" aria-hidden="true" />
        <h2 id="editor-heading" className="text-base font-semibold">
          Your post
        </h2>
        <span className="ml-auto text-xs text-muted-foreground">
          {hasDraft ? "Draft saved in this browser" : "Draft"}
        </span>
      </div>
      <div className="p-5 sm:p-6">
        <label htmlFor="your-name" className="mb-2 block text-sm font-medium">
          Your name
        </label>
        <Input
          id="your-name"
          placeholder="e.g. Alex Morgan"
          value={name}
          onChange={(event) => onNameChange(event.target.value)}
          className="h-11 bg-card shadow-none"
          autoComplete="name"
        />
        <label htmlFor="your-post" className="mb-2 mt-6 block text-sm font-medium">
          What’s your story?
        </label>
        <Textarea
          id="your-post"
          placeholder="Start with a moment, a lesson, or something that changed the way you think…"
          value={post}
          onChange={(event) => onPostChange(event.target.value)}
          aria-describedby="character-count"
          aria-invalid={overLimit}
          className="min-h-[330px] resize-y bg-card p-4 text-base leading-7 shadow-none"
        />
        <div className="mt-3 flex items-center justify-between gap-3">
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                disabled={!hasDraft}
                className="h-9 px-2 text-xs text-muted-foreground"
              >
                <Trash2 className="size-3.5" aria-hidden="true" />
                Clear draft
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Clear this draft?</AlertDialogTitle>
                <AlertDialogDescription>
                  Your name and post are removed from this browser. This cannot be undone.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Keep draft</AlertDialogCancel>
                <AlertDialogAction onClick={onClear}>Clear draft</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
          <div className="flex items-center gap-3">
            <span
              id="character-count"
              className={`text-xs tabular-nums ${overLimit ? "font-semibold text-destructive" : "text-muted-foreground"}`}
            >
              {getCharacterCount(post)} / {POST_LIMIT}
              {overLimit && <span>{` · ${overBy} over`}</span>}
            </span>
            {/* Said once on crossing the limit; the running count stays in the counter. */}
            <span role="status" className="sr-only">
              {overLimit ? `Your post is over LinkedIn’s limit of ${POST_LIMIT} characters.` : ""}
            </span>
            <CopyPostButton post={post} />
          </div>
        </div>
      </div>
    </section>
  );
}
