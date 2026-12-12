import { useEffect, useId, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { ChevronDown, Download, Plus, RotateCcw, SlidersHorizontal, Upload, X } from "lucide-react";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Switch } from "@/components/ui/switch";
import { downloadText, readFileText } from "@/lib/files";
import {
  addAvoidPhrase,
  addNeverMention,
  describeRules,
  LINKEDIN_MAX_CHARS,
  removeAvoidPhrase,
  removeNeverMention,
  type EmojiUse,
  type WritingRules,
} from "@/lib/rules";
import { exportRules, importRules, MAX_FILE_CHARS, RULES_FILE_NAME } from "@/lib/rules-file";

type RulesPanelProps = {
  rules: WritingRules;
  onChange: (update: (current: WritingRules) => WritingRules) => void;
  onReset: () => void;
};

const emojiOptions: { value: EmojiUse; label: string }[] = [
  { value: "none", label: "None" },
  { value: "few", label: "A few" },
  { value: "free", label: "Any" },
];

export function RulesPanel({ rules, onChange, onReset }: RulesPanelProps) {
  const [open, setOpen] = useState(false);
  const id = useId();

  return (
    <Collapsible asChild open={open} onOpenChange={setOpen}>
      <section aria-labelledby={`${id}-heading`} className="studio-card">
        <div className="flex flex-wrap items-center gap-3 px-5 pt-5 sm:px-6">
          <SlidersHorizontal className="size-[18px] text-primary" aria-hidden="true" />
          <h2 id={`${id}-heading`} className="text-base font-semibold">
            Your writing rules
          </h2>
          <CollapsibleTrigger asChild>
            <Button
              variant="ghost"
              size="sm"
              className="ml-auto h-9 px-2 text-xs text-muted-foreground"
            >
              {open ? "Hide rules" : "Change rules"}
              <ChevronDown
                className={`size-3.5 transition-transform ${open ? "rotate-180" : ""}`}
                aria-hidden="true"
              />
            </Button>
          </CollapsibleTrigger>
        </div>
        <p className="px-5 pb-5 pt-3 text-xs leading-5 text-muted-foreground sm:px-6">
          {describeRules(rules).join(" · ")}
        </p>
        <CollapsibleContent>
          <div className="space-y-6 border-t px-5 py-5 sm:px-6">
            <fieldset>
              <legend className="text-sm font-medium">Length to aim for</legend>
              <div className="mt-2 grid grid-cols-2 gap-3">
                <LengthInput
                  label="From (characters)"
                  value={rules.lengthMin}
                  onCommit={(lengthMin) =>
                    onChange((r) => ({
                      ...r,
                      lengthMin,
                      lengthMax: Math.max(r.lengthMax, lengthMin),
                    }))
                  }
                />
                <LengthInput
                  label="To (characters)"
                  value={rules.lengthMax}
                  onCommit={(lengthMax) => onChange((r) => ({ ...r, lengthMax }))}
                />
              </div>
            </fieldset>

            <div className="space-y-3">
              <SwitchRow
                label="Allow hashtags"
                checked={rules.hashtags}
                onChange={(hashtags) => onChange((r) => ({ ...r, hashtags }))}
              />
              <SwitchRow
                label="Allow links"
                checked={rules.links}
                onChange={(links) => onChange((r) => ({ ...r, links }))}
              />
            </div>

            <fieldset>
              <legend id={`${id}-emoji`} className="text-sm font-medium">
                Emoji
              </legend>
              <RadioGroup
                aria-labelledby={`${id}-emoji`}
                value={rules.emoji}
                onValueChange={(emoji) => onChange((r) => ({ ...r, emoji: emoji as EmojiUse }))}
                className="mt-2 flex flex-wrap gap-x-5 gap-y-2"
              >
                {emojiOptions.map((option) => (
                  <div key={option.value} className="flex items-center gap-2">
                    <RadioGroupItem id={`${id}-emoji-${option.value}`} value={option.value} />
                    <Label htmlFor={`${id}-emoji-${option.value}`} className="font-normal">
                      {option.label}
                    </Label>
                  </div>
                ))}
              </RadioGroup>
            </fieldset>

            <TagList
              label="Phrases to avoid"
              listLabel="Avoided phrases"
              hint="Words that make a post sound generic. Each is flagged if it appears."
              placeholder="e.g. synergy"
              items={rules.avoid.map((phrase) => phrase.text)}
              onAdd={(text) => onChange((r) => addAvoidPhrase(r, text))}
              onRemove={(text) => onChange((r) => removeAvoidPhrase(r, text))}
            />

            <TagList
              label="Never mention"
              listLabel="Names never mentioned"
              hint="Names that must not appear, such as an employer or a client. Stored only in this browser."
              placeholder="e.g. a company name"
              items={rules.neverMention}
              onAdd={(name) => onChange((r) => addNeverMention(r, name))}
              onRemove={(name) => onChange((r) => removeNeverMention(r, name))}
            />

            <RulesFile rules={rules} onImport={(imported) => onChange(() => imported)} />

            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="outline" size="sm" className="h-9 text-xs">
                  <RotateCcw className="size-3.5" aria-hidden="true" />
                  Reset to defaults
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Reset your writing rules?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Your lengths, phrases and names go back to the starting set. This cannot be
                    undone.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Keep my rules</AlertDialogCancel>
                  <AlertDialogAction onClick={onReset}>Reset rules</AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </CollapsibleContent>
      </section>
    </Collapsible>
  );
}

type FileMessage = { tone: "ok" | "error"; text: string };

/** Save the rules as a file, or replace them with the rules in a file. */
function RulesFile({
  rules,
  onImport,
}: {
  rules: WritingRules;
  onImport: (rules: WritingRules) => void;
}) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<FileMessage | null>(null);
  const [pending, setPending] = useState<{ rules: WritingRules; fileName: string } | null>(null);

  const save = () =>
    setMessage(
      downloadText(RULES_FILE_NAME, exportRules(rules))
        ? { tone: "ok", text: `Saved as ${RULES_FILE_NAME}.` }
        : { tone: "error", text: "This browser could not save the file." },
    );

  const read = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    // Cleared so that choosing the same file again is still a change.
    event.target.value = "";
    if (!file) return;
    setMessage(null);
    // A character is at most four bytes, so anything larger is never read.
    if (file.size > MAX_FILE_CHARS * 4) {
      setMessage({ tone: "error", text: "That file is too large to hold writing rules." });
      return;
    }
    let text: string;
    try {
      text = await readFileText(file);
    } catch {
      setMessage({ tone: "error", text: "That file could not be read." });
      return;
    }
    const result = importRules(text);
    if (result.ok) setPending({ rules: result.rules, fileName: file.name });
    else setMessage({ tone: "error", text: result.reason });
  };

  const replace = () => {
    if (!pending) return;
    onImport(pending.rules);
    setMessage({ tone: "ok", text: `Rules imported from ${pending.fileName}.` });
    setPending(null);
  };

  return (
    <div>
      <p id={`${id}-label`} className="text-sm font-medium">
        Use your rules in another browser
      </p>
      <p className="mt-1 text-xs leading-5 text-muted-foreground">
        Export saves your rules as a file, including the names you never mention. Import replaces
        the rules here with the ones in a file.
      </p>
      <div role="group" aria-labelledby={`${id}-label`} className="mt-3 flex flex-wrap gap-2">
        <Button variant="outline" size="sm" className="h-9 text-xs" onClick={save}>
          <Download className="size-3.5" aria-hidden="true" />
          Export rules
        </Button>
        <Button
          variant="outline"
          size="sm"
          className="h-9 text-xs"
          onClick={() => input.current?.click()}
        >
          <Upload className="size-3.5" aria-hidden="true" />
          Import rules
        </Button>
        <input
          ref={input}
          type="file"
          accept="application/json,.json"
          aria-label="Rules file to import"
          className="sr-only"
          tabIndex={-1}
          onChange={read}
        />
      </div>
      <p
        role="status"
        className={`mt-2 min-h-5 text-xs leading-5 ${
          message?.tone === "error" ? "text-destructive" : "text-muted-foreground"
        }`}
      >
        {message?.text}
      </p>
      <AlertDialog open={pending !== null} onOpenChange={(open) => !open && setPending(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Replace your writing rules?</AlertDialogTitle>
            <AlertDialogDescription>
              {pending &&
                `${pending.fileName} holds: ${describeRules(pending.rules).join(" · ")}. `}
              The rules you have now are replaced. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep my rules</AlertDialogCancel>
            <AlertDialogAction onClick={replace}>Replace rules</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function SwitchRow({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  const id = useId();
  return (
    <div className="flex items-center justify-between gap-3">
      <Label htmlFor={id} className="font-normal">
        {label}
      </Label>
      <Switch id={id} checked={checked} onCheckedChange={onChange} />
    </div>
  );
}

/** A number box that is free while typing and commits a valid length on leaving it. */
function LengthInput({
  label,
  value,
  onCommit,
}: {
  label: string;
  value: number;
  onCommit: (value: number) => void;
}) {
  const id = useId();
  const [text, setText] = useState(String(value));
  const [commits, setCommits] = useState(0);

  // Show the cleaned value after every commit, even when it did not change.
  useEffect(() => setText(String(value)), [value, commits]);

  const commit = () => {
    const number = Number(text);
    if (text.trim() !== "" && Number.isFinite(number)) onCommit(number);
    setCommits((count) => count + 1);
  };

  return (
    <div>
      <Label htmlFor={id} className="text-xs font-normal text-muted-foreground">
        {label}
      </Label>
      <Input
        id={id}
        type="number"
        inputMode="numeric"
        min={100}
        max={LINKEDIN_MAX_CHARS}
        step={50}
        value={text}
        onChange={(event) => setText(event.target.value)}
        onBlur={commit}
        onKeyDown={(event) => event.key === "Enter" && event.currentTarget.blur()}
        className="mt-1 h-10 bg-card shadow-none"
      />
    </div>
  );
}

function TagList({
  label,
  listLabel,
  hint,
  placeholder,
  items,
  onAdd,
  onRemove,
}: {
  label: string;
  listLabel: string;
  hint: string;
  placeholder: string;
  items: string[];
  onAdd: (text: string) => void;
  onRemove: (text: string) => void;
}) {
  const id = useId();
  const [text, setText] = useState("");

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!text.trim()) return;
    onAdd(text);
    setText("");
  };

  return (
    <div>
      <Label htmlFor={id}>{label}</Label>
      <p id={`${id}-hint`} className="mt-1 text-xs leading-5 text-muted-foreground">
        {hint}
      </p>
      {items.length > 0 && (
        <ul aria-label={listLabel} className="mt-3 flex flex-wrap gap-2">
          {items.map((item) => (
            <li
              key={item}
              className="inline-flex max-w-full items-center gap-1 rounded-full border bg-muted/50 py-0.5 pl-3 pr-1 text-xs"
            >
              <span className="min-w-0 break-words">{item}</span>
              <button
                type="button"
                onClick={() => onRemove(item)}
                aria-label={`Remove ${item}`}
                className="flex size-6 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
              >
                <X className="size-3" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <form onSubmit={submit} className="mt-3 flex gap-2">
        <Input
          id={id}
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder={placeholder}
          aria-describedby={`${id}-hint`}
          className="h-10 bg-card shadow-none"
        />
        <Button type="submit" variant="outline" className="h-10 shrink-0" disabled={!text.trim()}>
          <Plus className="size-4" aria-hidden="true" />
          Add
        </Button>
      </form>
    </div>
  );
}
