import { PenLine } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { getCharacterCount, isOverLimit, POST_LIMIT } from "@/lib/post";

type PostEditorProps = {
  name: string;
  post: string;
  onNameChange: (name: string) => void;
  onPostChange: (post: string) => void;
};

export function PostEditor({ name, post, onNameChange, onPostChange }: PostEditorProps) {
  const overLimit = isOverLimit(post);
  return (
    <section aria-labelledby="editor-heading" className="studio-card">
      <div className="card-heading">
        <PenLine className="size-[18px] text-primary" aria-hidden="true" />
        <h2 id="editor-heading" className="text-base font-semibold">
          Your post
        </h2>
        <span className="ml-auto text-xs text-muted-foreground">Draft</span>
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
        <div className="mt-3 flex items-center justify-end">
          <span
            id="character-count"
            className={`text-xs tabular-nums ${overLimit ? "font-semibold text-destructive" : "text-muted-foreground"}`}
          >
            {getCharacterCount(post)} / {POST_LIMIT}
          </span>
        </div>
      </div>
    </section>
  );
}
