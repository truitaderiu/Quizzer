import { useEffect, useRef } from 'react';
import { IconClose } from './Icons';

interface ShortcutsDialogProps {
  open: boolean;
  onClose: () => void;
}

export function ShortcutsDialog({ open, onClose }: ShortcutsDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open) {
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      closedby="any"
      aria-labelledby="shortcuts-dialog-title"
      onClose={onClose}
    >
      <div className="dialog-header">
        <h1 id="shortcuts-dialog-title">Dreceres de teclat</h1>
        <button
          type="button"
          className="btn btn-icon btn-ghost"
          onClick={() => dialogRef.current?.close()}
          aria-label="Tancar"
          autoFocus
        >
          <IconClose />
        </button>
      </div>
      <div className="dialog-body">
        <table className="shortcut-table">
          <tbody>
            <tr>
              <td>Preguntes V/F</td>
              <td style={{ textAlign: 'right' }}>
                <kbd>V</kbd> / <kbd>F</kbd>
              </td>
            </tr>
            <tr>
              <td>Opcions test (MCQ)</td>
              <td style={{ textAlign: 'right' }}>
                <kbd>1</kbd>–<kbd>5</kbd> o <kbd>A</kbd>–<kbd>E</kbd>
              </td>
            </tr>
            <tr>
              <td>Pregunta anterior / següent</td>
              <td style={{ textAlign: 'right' }}>
                <kbd>←</kbd> / <kbd>→</kbd> o <kbd>Enter</kbd>
              </td>
            </tr>
            <tr>
              <td>Deixar en blanc (en simulacre)</td>
              <td style={{ textAlign: 'right' }}>
                <kbd>Retrocés</kbd>
              </td>
            </tr>
            <tr>
              <td>Obrir / tancar formulari</td>
              <td style={{ textAlign: 'right' }}>
                <kbd>Shift</kbd> + <kbd>F</kbd>
              </td>
            </tr>
            <tr>
              <td>Obrir aquesta ajuda</td>
              <td style={{ textAlign: 'right' }}>
                <kbd>?</kbd>
              </td>
            </tr>
            <tr>
              <td>Tancar panell o finestra</td>
              <td style={{ textAlign: 'right' }}>
                <kbd>Esc</kbd>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </dialog>
  );
}
