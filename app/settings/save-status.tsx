import type { SaveState } from "./actions";

export function SaveStatus({ state }: { state: SaveState }) {
  if (state.status === "idle") {
    return null;
  }
  return (
    <p role="status" className={`save-status save-status-${state.status}`}>
      {state.message}
    </p>
  );
}
