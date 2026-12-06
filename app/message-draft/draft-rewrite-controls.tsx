"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { channels, messageLanguages } from "@/core";
import type { DraftRewriteChoice, ShownDraft } from "./message-actions";

const quickInstructions = ["Shorter", "More casual", "More formal", "Mention the FC Växjö app"];

function ChoiceButtons<T extends string>({
  label,
  options,
  current,
  disabled,
  onChoose,
}: {
  label: string;
  options: readonly T[];
  current: T;
  disabled: boolean;
  onChoose: (option: T) => void;
}) {
  return (
    <div className="draft-buttons" role="group" aria-label={label}>
      <span className="meta">{label}:</span>
      {options.map((option) => (
        <button
          key={option}
          type="button"
          className="action-button"
          aria-pressed={option === current}
          disabled={disabled || option === current}
          onClick={() => onChoose(option)}
        >
          {option}
        </button>
      ))}
    </div>
  );
}

function FreeTextInstruction({ disabled, onRewrite }: { disabled: boolean; onRewrite: (instruction: string) => void }) {
  const [instruction, setInstruction] = useState("");

  function submit(event: FormEvent) {
    event.preventDefault();
    if (instruction.trim() === "") return;
    onRewrite(instruction);
    setInstruction("");
  }

  return (
    <form className="draft-instruction" onSubmit={submit}>
      <input
        aria-label="Rewrite instruction"
        placeholder="Tell it how to rewrite the draft"
        value={instruction}
        onChange={(event) => setInstruction(event.target.value)}
      />
      <button type="submit" className="action-button" disabled={disabled || instruction.trim() === ""}>
        Rewrite
      </button>
    </form>
  );
}

export function DraftRewriteControls({
  draft,
  disabled,
  onRewrite,
}: {
  draft: ShownDraft;
  disabled: boolean;
  onRewrite: (choice: DraftRewriteChoice) => void;
}) {
  return (
    <div className="draft-rewrite">
      <div className="draft-buttons draft-quick-rewrites" role="group" aria-label="Quick rewrites">
        {quickInstructions.map((instruction) => (
          <button
            key={instruction}
            type="button"
            className="action-button"
            disabled={disabled}
            onClick={() => onRewrite({ instruction })}
          >
            {instruction}
          </button>
        ))}
      </div>
      <FreeTextInstruction disabled={disabled} onRewrite={(instruction) => onRewrite({ instruction })} />
      <div className="draft-choices">
        <ChoiceButtons
          label="Channel"
          options={channels}
          current={draft.channel}
          disabled={disabled}
          onChoose={(channel) => onRewrite({ channel })}
        />
        <ChoiceButtons
          label="Language"
          options={messageLanguages}
          current={draft.language}
          disabled={disabled}
          onChoose={(language) => onRewrite({ language })}
        />
      </div>
    </div>
  );
}
