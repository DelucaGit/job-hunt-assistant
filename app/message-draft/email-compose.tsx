"use client";

import { createContext, useCallback, useContext, useEffect, useEffectEvent, useRef, useState } from "react";
import type { ReactNode, RefObject } from "react";
import type { ShownDraft } from "./message-actions";

type ComposeListener = () => void;

type EmailCompose = {
  compose(): void;
  subscribe(listener: ComposeListener): () => void;
};

const EmailComposeContext = createContext<EmailCompose | null>(null);

/** Lets a "Contact" action and the Message Draft panel of the same Contact talk to each other. */
export function EmailComposeProvider({ children }: { children: ReactNode }) {
  const listeners = useRef(new Set<ComposeListener>());
  const compose = useCallback(() => listeners.current.forEach((listener) => listener()), []);
  const subscribe = useCallback((listener: ComposeListener) => {
    listeners.current.add(listener);
    return () => {
      listeners.current.delete(listener);
    };
  }, []);
  return <EmailComposeContext value={{ compose, subscribe }}>{children}</EmailComposeContext>;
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
 * When the Contact action is pressed: brings the panel into view, switches the draft to an Email
 * if it is in another Channel, and focuses the subject (or Generate when there is no draft yet).
 */
export function useEmailComposeTarget({
  panel,
  draft,
  isBusy,
  rewriteAsEmail,
}: {
  panel: RefObject<HTMLElement | null>;
  draft: ShownDraft | null;
  isBusy: boolean;
  rewriteAsEmail: (draft: ShownDraft) => void;
}) {
  const { subscribe } = useEmailComposeContext();
  const [awaitingEmail, setAwaitingEmail] = useState(false);

  const onCompose = useEffectEvent(() => {
    panel.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    if (draft && draft.channel !== "Email" && !isBusy) {
      setAwaitingEmail(true);
      rewriteAsEmail(draft);
      return;
    }
    focusWhereWritingStarts(panel.current);
  });

  useEffect(() => subscribe(() => onCompose()), [subscribe]);

  useEffect(() => {
    if (!awaitingEmail || isBusy) return;
    setAwaitingEmail(false);
    if (draft?.channel === "Email") focusWhereWritingStarts(panel.current);
  }, [awaitingEmail, isBusy, draft, panel]);
}
