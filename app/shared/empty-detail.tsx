// The detail pane when no item is selected: the tab's empty message when its list is empty,
// else a prompt to select an item, with the keyboard hint.
// A message shown in place of an item (not found, moved elsewhere) uses the same "empty-detail" class.
export function EmptyDetail({
  isListEmpty,
  emptyMessage,
  selectPrompt,
}: {
  isListEmpty: boolean;
  emptyMessage: string;
  selectPrompt: string;
}) {
  if (isListEmpty) return <p className="empty-detail">{emptyMessage}</p>;

  return (
    <div className="empty-detail">
      <p>{selectPrompt}</p>
      <p className="keyboard-hint">
        Use <kbd>↑</kbd> <kbd>↓</kbd> to move and <kbd>Enter</kbd> to open. <kbd>Esc</kbd> closes it.
      </p>
    </div>
  );
}
