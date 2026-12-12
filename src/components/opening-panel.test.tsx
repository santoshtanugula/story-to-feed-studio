import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { OpeningPanel } from "./opening-panel";
import { openingChecks } from "@/lib/opening";

describe("OpeningPanel", () => {
  it("explains itself before there is a post", () => {
    render(<OpeningPanel checks={[]} device="desktop" />);
    expect(screen.getByText(/before “see more”/)).toBeInTheDocument();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("lists the opening checks and counts those in place", () => {
    const post = "I was laid off after 9 years.\nNobody warned me.\nIt was over.\nHidden line.";
    render(<OpeningPanel checks={openingChecks(post)} device="desktop" />);
    expect(screen.getByRole("status")).toHaveTextContent("2 of 3 in place on desktop");
    const list = screen.getByRole("list", { name: "Opening checks" });
    expect(within(list).getByText("A person in the opening")).toBeInTheDocument();
    expect(within(list).getByText("A concrete number")).toBeInTheDocument();
    expect(within(list).getByText(/ends on a finished thought/)).toBeInTheDocument();
  });

  it("says when the phone opening was checked", () => {
    const post = "I was laid off after 9 years.\nNobody warned me.\nIt was over.\nHidden line.";
    render(<OpeningPanel checks={openingChecks(post, "phone")} device="phone" />);
    expect(screen.getByRole("status")).toHaveTextContent("2 of 3 in place on a phone");
  });
});
