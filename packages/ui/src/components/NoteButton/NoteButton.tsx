import styles from './NoteButton.module.css';

export interface NoteButtonProps {
  text: string;
  onOpen: () => void;
}

// Remarks cut to one line in a table cell; the full text opens on click.
export function NoteButton({ text, onOpen }: Readonly<NoteButtonProps>) {
  if (!text) return <span className={styles.none}>—</span>;
  return (
    <button
      type="button"
      className={styles.note}
      title="View full remarks"
      onClick={(event) => {
        event.stopPropagation();
        onOpen();
      }}
    >
      {text}
    </button>
  );
}
