import { Monitor, Moon, Sun } from "lucide-react";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import type { ThemeChoice } from "@/lib/theme";

const options: { value: ThemeChoice; label: string; icon: typeof Sun }[] = [
  { value: "system", label: "Match my device", icon: Monitor },
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
];

type ThemeSwitchProps = {
  choice: ThemeChoice;
  onChange: (choice: ThemeChoice) => void;
  className?: string;
};

export function ThemeSwitch({ choice, onChange, className }: ThemeSwitchProps) {
  return (
    <ToggleGroup
      type="single"
      size="sm"
      aria-label="Theme"
      value={choice}
      // Radix clears the value when the chosen item is pressed again; one is always chosen here.
      onValueChange={(value) => value && onChange(value as ThemeChoice)}
      className={className}
    >
      {options.map(({ value, label, icon: Icon }) => (
        <ToggleGroupItem
          key={value}
          value={value}
          aria-label={label}
          title={label}
          className="size-9 p-0"
        >
          <Icon className="size-4" aria-hidden="true" />
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
