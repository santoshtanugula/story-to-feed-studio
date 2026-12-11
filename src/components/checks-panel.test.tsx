import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ChecksPanel } from "./checks-panel";
import { preflight } from "@/lib/preflight";
import { DEFAULT_RULES, normalizeRules } from "@/lib/rules";

describe("ChecksPanel", () => {
  it("gives no verdict before there is a post", () => {
    render(<ChecksPanel checks={[]} />);
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    expect(screen.getByText(/checked as you type/)).toBeInTheDocument();
  });

  it("lists each check and shows the worst status", () => {
    render(<ChecksPanel checks={preflight("We leverage data. #growth", DEFAULT_RULES)} />);
    expect(screen.getByRole("status")).toHaveTextContent("Worth a second look");
    const list = screen.getByRole("list", { name: "Post checks" });
    expect(within(list).getByText("None of your avoided phrases")).toBeInTheDocument();
    expect(within(list).getByText(/Found: leverage/)).toBeInTheDocument();
    expect(within(list).getByText("No hashtags")).toBeInTheDocument();
  });

  it("says fix before posting when a check fails", () => {
    const rules = normalizeRules({ neverMention: ["Acme"] });
    render(<ChecksPanel checks={preflight("A day at Acme.", rules)} />);
    expect(screen.getByRole("status")).toHaveTextContent("Fix before posting");
  });

  it("says ready to post when every check passes", () => {
    render(
      <ChecksPanel
        checks={preflight("The market was flat that week.\n\n".repeat(45), DEFAULT_RULES)}
      />,
    );
    expect(screen.getByRole("status")).toHaveTextContent("Ready to post");
  });
});
