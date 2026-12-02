"use client";

import { type LucideIcon, Monitor, Moon, Sun } from "lucide-react";
import { useState } from "react";
import { themeAttributeFor, themeChoices, themeCookieName, type ThemeChoice } from "./theme";

const choiceLabels: Record<ThemeChoice, string> = {
  system: "System",
  light: "Light",
  dark: "Dark",
};

const choiceIcons: Record<ThemeChoice, LucideIcon> = {
  system: Monitor,
  light: Sun,
  dark: Moon,
};

const oneYearInSeconds = 60 * 60 * 24 * 365;

function rememberThemeChoice(choice: ThemeChoice) {
  const lifetime = choice === "system" ? 0 : oneYearInSeconds;
  document.cookie = `${themeCookieName}=${choice}; path=/; max-age=${lifetime}; samesite=lax`;
}

function applyThemeChoice(choice: ThemeChoice) {
  const attribute = themeAttributeFor(choice);
  if (attribute) {
    document.documentElement.dataset.theme = attribute;
  } else {
    delete document.documentElement.dataset.theme;
  }
}

function ThemeOption({
  choice,
  isChecked,
  onChoose,
}: {
  choice: ThemeChoice;
  isChecked: boolean;
  onChoose: () => void;
}) {
  const ChoiceIcon = choiceIcons[choice];
  return (
    <label className="theme-control-option" title={choiceLabels[choice]}>
      <input type="radio" name="theme" value={choice} checked={isChecked} onChange={onChoose} />
      <span className="theme-control-choice">
        <ChoiceIcon className="theme-control-icon" size={16} aria-hidden="true" />
        <span className="theme-control-choice-label">{choiceLabels[choice]}</span>
      </span>
    </label>
  );
}

export function ThemeControl({ initialChoice }: { initialChoice: ThemeChoice }) {
  const [currentChoice, setCurrentChoice] = useState(initialChoice);

  function choose(choice: ThemeChoice) {
    setCurrentChoice(choice);
    applyThemeChoice(choice);
    rememberThemeChoice(choice);
  }

  return (
    <fieldset className="theme-control">
      <legend className="theme-control-legend">Theme</legend>
      <div className="theme-control-options">
        {themeChoices.map((choice) => (
          <ThemeOption
            key={choice}
            choice={choice}
            isChecked={currentChoice === choice}
            onChoose={() => choose(choice)}
          />
        ))}
      </div>
    </fieldset>
  );
}
