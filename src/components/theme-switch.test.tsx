import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ThemeSwitch } from "./theme-switch";

describe("ThemeSwitch", () => {
  it("offers the device setting, light and dark, with the choice marked", () => {
    render(<ThemeSwitch choice="system" onChange={() => {}} />);
    expect(screen.getByRole("radiogroup", { name: "Theme" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Match my device" })).toBeChecked();
    expect(screen.getByRole("radio", { name: "Light" })).not.toBeChecked();
    expect(screen.getByRole("radio", { name: "Dark" })).not.toBeChecked();
  });

  it("passes on the theme that is picked", () => {
    const onChange = vi.fn();
    render(<ThemeSwitch choice="system" onChange={onChange} />);
    fireEvent.click(screen.getByRole("radio", { name: "Dark" }));
    expect(onChange).toHaveBeenCalledExactlyOnceWith("dark");
  });

  it("keeps a theme chosen when the chosen one is pressed again", () => {
    const onChange = vi.fn();
    render(<ThemeSwitch choice="dark" onChange={onChange} />);
    fireEvent.click(screen.getByRole("radio", { name: "Dark" }));
    expect(onChange).not.toHaveBeenCalled();
  });
});
