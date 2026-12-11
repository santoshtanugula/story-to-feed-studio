import { fireEvent, render, screen, within } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { RulesPanel } from "./rules-panel";
import { DEFAULT_RULES, normalizeRules, type WritingRules } from "@/lib/rules";

/** The panel with real state behind it, as the page wires it. */
function Harness({
  onRules,
  onReset,
}: {
  onRules?: (r: WritingRules) => void;
  onReset?: () => void;
}) {
  const [rules, setRules] = useState(DEFAULT_RULES);
  onRules?.(rules);
  return (
    <RulesPanel
      rules={rules}
      onChange={(update) => setRules((current) => normalizeRules(update(current)))}
      onReset={() => {
        setRules(DEFAULT_RULES);
        onReset?.();
      }}
    />
  );
}

function openPanel() {
  let latest = DEFAULT_RULES;
  const onReset = vi.fn();
  render(<Harness onRules={(r) => (latest = r)} onReset={onReset} />);
  fireEvent.click(screen.getByRole("button", { name: "Change rules" }));
  return { rules: () => latest, onReset };
}

describe("RulesPanel", () => {
  it("sums up the rules while closed", () => {
    render(<Harness />);
    expect(screen.getByText(/1,200–2,000 characters · no hashtags/)).toBeInTheDocument();
    expect(screen.queryByLabelText("Allow hashtags")).not.toBeInTheDocument();
  });

  it("turns hashtags and links on", () => {
    const { rules } = openPanel();
    fireEvent.click(screen.getByRole("switch", { name: "Allow hashtags" }));
    fireEvent.click(screen.getByRole("switch", { name: "Allow links" }));
    expect(rules().hashtags).toBe(true);
    expect(rules().links).toBe(true);
    expect(screen.getByText(/hashtags allowed · links allowed/)).toBeInTheDocument();
  });

  it("changes the emoji rule", () => {
    const { rules } = openPanel();
    fireEvent.click(screen.getByRole("radio", { name: "None" }));
    expect(rules().emoji).toBe("none");
  });

  it("commits a length when the box is left", () => {
    const { rules } = openPanel();
    const from = screen.getByLabelText("From (characters)");
    fireEvent.change(from, { target: { value: "600" } });
    expect(rules().lengthMin).toBe(1200);
    fireEvent.blur(from);
    expect(rules().lengthMin).toBe(600);
  });

  it("shows the cleaned value after an out-of-range length", () => {
    const { rules } = openPanel();
    const to = screen.getByLabelText("To (characters)");
    fireEvent.change(to, { target: { value: "500" } });
    fireEvent.blur(to);
    expect(rules().lengthMax).toBe(1200);
    expect(to).toHaveValue(1200);
    fireEvent.change(to, { target: { value: "" } });
    fireEvent.blur(to);
    expect(to).toHaveValue(1200);
  });

  it("raises the upper length when the lower one passes it", () => {
    const { rules } = openPanel();
    const from = screen.getByLabelText("From (characters)");
    fireEvent.change(from, { target: { value: "2500" } });
    fireEvent.blur(from);
    expect(rules().lengthMin).toBe(2500);
    expect(screen.getByLabelText("To (characters)")).toHaveValue(2500);
  });

  it("adds and removes a phrase to avoid", () => {
    const { rules } = openPanel();
    const input = screen.getByLabelText("Phrases to avoid");
    fireEvent.change(input, { target: { value: "synergy" } });
    fireEvent.submit(input.closest("form")!);
    const list = screen.getByRole("list", { name: "Avoided phrases" });
    expect(within(list).getByText("synergy")).toBeInTheDocument();
    expect(input).toHaveValue("");
    fireEvent.click(within(list).getByRole("button", { name: "Remove synergy" }));
    expect(rules().avoid.some((p) => p.text === "synergy")).toBe(false);
  });

  it("adds a name never to mention", () => {
    const { rules } = openPanel();
    expect(screen.queryByRole("list", { name: "Names never mentioned" })).not.toBeInTheDocument();
    const input = screen.getByLabelText("Never mention");
    fireEvent.change(input, { target: { value: "Acme" } });
    fireEvent.submit(input.closest("form")!);
    expect(rules().neverMention).toEqual(["Acme"]);
    expect(screen.getByText(/1 name never mentioned/)).toBeInTheDocument();
  });

  it("asks before resetting", () => {
    const { rules, onReset } = openPanel();
    fireEvent.click(screen.getByRole("switch", { name: "Allow hashtags" }));
    fireEvent.click(screen.getByRole("button", { name: "Reset to defaults" }));
    expect(onReset).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Reset rules" }));
    expect(onReset).toHaveBeenCalledTimes(1);
    expect(rules()).toEqual(DEFAULT_RULES);
  });
});
