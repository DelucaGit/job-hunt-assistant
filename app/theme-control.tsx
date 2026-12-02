"use client";

import { useState } from "react";
import { themeAttributeFor, themeChoices, themeCookieName, type ThemeChoice } from "./theme";

const choiceLabels: Record<ThemeChoice, string> = {
  system: "System",
  light: "Light",
  dark: "Dark",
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
          <label key={choice} className="theme-control-option">
            <input
              type="radio"
              name="theme"
              value={choice}
              checked={currentChoice === choice}
              onChange={() => choose(choice)}
            />
            <span>{choiceLabels[choice]}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
