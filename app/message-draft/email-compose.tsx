"use client";

import { createContext, useContext, useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import type { ReactNode, RefObject } from "react";
import type { ShownDraft } from "./message-actions";

type ComposeListener = () => void;

type EmailCompose = {
  compose(): void;
  /** Sets the one listener, the Contact's Message Draft panel; returns how to remove it. */
  listen(listener: ComposeListener): () => void;
};

const EmailComposeContext = createContext<EmailCompose | null>(null);

/** Lets a "Contact" action and the Message Draft panel of the same Contact talk to each other. */
export function EmailComposeProvider({ children }: { children: ReactNode }) {
  const panelListener = useRef<ComposeListener | null>(null);
  const emailCompose = useMemo<EmailCompose>(
    () => ({
      compose: () => panelListener.current?.(),
      listen(listener) {
        panelListener.current = listener;
        return () => {
          if (panelListener.current === listener) panelListener.current = null;
        };
      },
    }),
    [],
  );
  return <EmailComposeContext value={emailCompose}>{children}</EmailComposeContext>;
}

function useEmailComposeContext(): EmailCompose {
  const context = useContext(EmailComposeContext);
  if (context === null) throw new Error("Email compose is used outside an EmailComposeProvider.");
  return context;
}

export function useComposeEmail(): () => void {
  return useEmailComposeContext().compose;
}

function focusWhereWritingStarts(panel: HTMLElement | null) {
  const field = panel?.querySelector<HTMLElement>(".draft-editor input, .draft-editor textarea");
  (field ?? panel?.querySelector<HTMLElement>("button:not(:disabled)"))?.focus();
}

/**
 * When the Contact action is pressed: brings the panel into view and makes Email the Channel. It
 * rewrites a draft in another Channel as an Email, or, with no draft yet, makes Generate write an
 * Email; then focuses the subject, or Generate when there is no draft yet.
 */
export function useEmailComposeTarget({
  panel,
  draft,
  isBusy,
  rewriteAsEmail,
  chooseEmailForGenerate,
}: {
  panel: RefObject<HTMLElement | null>;
  draft: ShownDraft | null;
  isBusy: boolean;
  rewriteAsEmail: (draft: ShownDraft) => void;
  chooseEmailForGenerate: () => void;
}) {
  const { listen } = useEmailComposeContext();
  const [awaitingEmail, setAwaitingEmail] = useState(false);

  const onCompose = useEffectEvent(() => {
    panel.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    if (draft && draft.channel !== "Email" && !isBusy) {
      setAwaitingEmail(true);
      rewriteAsEmail(draft);
      return;
    }
    if (!draft) chooseEmailForGenerate();
    focusWhereWritingStarts(panel.current);
  });

  useEffect(() => listen(() => onCompose()), [listen]);

  useEffect(() => {
    if (!awaitingEmail || isBusy) return;
    setAwaitingEmail(false);
    if (draft?.channel === "Email") focusWhereWritingStarts(panel.current);
  }, [awaitingEmail, isBusy, draft, panel]);
}
