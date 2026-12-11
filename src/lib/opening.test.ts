import { describe, expect, it } from "vitest";
import { hasNumber, hasPerson, openingChecks, openingEnding } from "./opening";

const status = (text: string, id: string) => openingChecks(text).find((c) => c.id === id)?.status;
const filler = "\nSecond line.\nThird line.\nA fourth line that is hidden.";

describe("hasPerson", () => {
  it.each(["I quit on a Monday.", "My manager said no.", "It took us a year.", "I’m still here."])(
    "finds a person in %j",
    (text) => expect(hasPerson(text)).toBe(true),
  );
  it.each(["Remote work is changing.", "The US market fell.", "Minimal design wins."])(
    "finds no person in %j",
    (text) => expect(hasPerson(text)).toBe(false),
  );
});

describe("hasNumber", () => {
  it.each(["Laid off after 9 years.", "Three interviews in.", "We spent 2 lakh.", "At 2am."])(
    "finds a number in %j",
    (text) => expect(hasNumber(text)).toBe(true),
  );
  it.each(["No one replied.", "Someone had to say it.", "Tension was high."])(
    "finds no number in %j",
    (text) => expect(hasNumber(text)).toBe(false),
  );
});

describe("openingEnding", () => {
  it("is the whole post when nothing is cut", () => {
    expect(openingEnding("One line.\nTwo lines.")).toBe("whole-post");
  });
  it("is open when the visible part ends on a question or a colon", () => {
    expect(openingEnding(`One.\nTwo.\nSo what changed?${filler}`)).toBe("open");
    expect(openingEnding(`One.\nTwo.\nHere is what I learned:${filler}`)).toBe("open");
  });
  it("is finished when the visible part ends on a full stop", () => {
    expect(openingEnding(`One.\nTwo.\nThat was the end of it.${filler}`)).toBe("finished");
    expect(openingEnding(`One.\nTwo.\nShe said “no.”${filler}`)).toBe("finished");
  });
  it("is mid-thought when a long opening is cut inside a sentence", () => {
    expect(openingEnding("word ".repeat(80))).toBe("mid-thought");
  });
});

describe("openingChecks", () => {
  it("returns nothing for an empty post", () => {
    expect(openingChecks("  \n ")).toEqual([]);
  });

  it("passes an opening with a person, a number and an open ending", () => {
    const post = `I was laid off after 9 years.\nNobody warned me.\nWhat happened next?${filler}`;
    expect(openingChecks(post).map((c) => c.status)).toEqual(["pass", "pass", "pass"]);
  });

  it("warns when the opening is about a topic with no figure", () => {
    const post = `Remote work is changing.\nCompanies are adapting.\nThe future is hybrid.${filler}`;
    expect(openingChecks(post).map((c) => c.status)).toEqual(["warn", "warn", "warn"]);
  });

  it("only looks at what is visible before see more", () => {
    const post = `Remote work is changing.\nCompanies adapt.\nThe future is hybrid.\nI saw 40 teams try.`;
    expect(status(post, "opening-person")).toBe("warn");
    expect(status(post, "opening-number")).toBe("warn");
  });

  it("never fails a post", () => {
    const all = [...openingChecks("Topic."), ...openingChecks(`A.\nB.\nC.${filler}`)];
    expect(all.some((c) => c.status === "fail")).toBe(false);
  });
});
