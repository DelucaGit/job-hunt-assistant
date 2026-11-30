"use client";

import { useActionState } from "react";
import type { AboutMe } from "@/core";
import { saveAboutMe } from "../actions";
import type { SaveState } from "../actions";
import { ownMessageSeparator, ownMessagesAsText } from "../form-format";
import { SaveStatus } from "../save-status";

const initialState: SaveState = { status: "idle" };

export function AboutMeForm({ aboutMe }: { aboutMe: AboutMe }) {
  const [state, save, isSaving] = useActionState(saveAboutMe, initialState);

  return (
    <form action={save} className="settings-form">
      <label>
        About Me
        <textarea name="text" rows={20} defaultValue={aboutMe.text} />
      </label>

      <label>
        Messages I have written myself, separated by a line with only “{ownMessageSeparator}”
        <textarea name="ownMessages" rows={10} defaultValue={ownMessagesAsText(aboutMe.ownMessages)} />
      </label>

      <div className="form-actions">
        <button type="submit" disabled={isSaving}>
          {isSaving ? "Saving…" : "Save About Me"}
        </button>
        <SaveStatus state={state} />
      </div>
    </form>
  );
}
