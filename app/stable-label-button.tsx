import type { ButtonHTMLAttributes } from "react";

type StableLabelButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> & {
  label: string;
  busyLabel: string;
  busy: boolean;
};

export function StableLabelButton({ label, busyLabel, busy, className, ...buttonProps }: StableLabelButtonProps) {
  return (
    <button type="button" {...buttonProps} className={`${className ?? "action-button"} stable-label-button`} aria-busy={busy}>
      <span className={busy ? "stable-label-reserved" : undefined}>{label}</span>
      <span className={busy ? undefined : "stable-label-reserved"}>{busyLabel}</span>
    </button>
  );
}
