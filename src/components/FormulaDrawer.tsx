import { useEffect, useRef } from 'react';
import type { FormulaSheet } from '../types/quiz';
import { renderLatexToHtml } from '../lib/katexRender';
import { DiagramRenderer } from './DiagramRenderer';
import { RichText } from './RichText';
import { IconClose } from './Icons';

interface FormulaDrawerProps {
  open: boolean;
  sheet?: FormulaSheet;
  highlightSectionId?: string;
  onClose: () => void;
}

export function FormulaDrawer({ open, sheet, highlightSectionId, onClose }: FormulaDrawerProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && sheet) {
      if (!dialog.open) dialog.showModal();
      if (highlightSectionId) {
        requestAnimationFrame(() => {
          const el = dialog.querySelector(`[data-formula-id="${CSS.escape(highlightSectionId)}"]`);
          el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open, sheet, highlightSectionId]);

  if (!sheet) return null;

  return (
    <dialog
      ref={dialogRef}
      className="formula-drawer"
      closedby="any"
      aria-labelledby="formula-drawer-title"
      onClose={onClose}
    >
      <div className="dialog-header">
        <div>
          <h1 id="formula-drawer-title">{sheet.title}</h1>
          {sheet.subtitle && (
            <p style={{ fontSize: 'var(--text-xs)', color: 'var(--ink-muted)', marginTop: '0.15rem' }}>
              {sheet.subtitle}
            </p>
          )}
        </div>
        <button
          type="button"
          className="btn btn-icon"
          onClick={() => dialogRef.current?.close()}
          aria-label="Tancar formulari"
          autoFocus
        >
          <IconClose />
        </button>
      </div>

      <div className="dialog-body">
        <div className="formula-sections">
          {sheet.sections.map((sec) => (
            <section
              key={sec.id}
              data-formula-id={sec.id}
              className={`formula-section ${highlightSectionId === sec.id ? 'is-highlighted' : ''}`}
            >
              <h2>{sec.title}</h2>
              {sec.diagrams && sec.diagrams.length > 0 && (
                <div className="question-visual" style={{ marginBottom: '0.75rem', flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: '1rem' }}>
                  {sec.diagrams.map((d, i) => (
                    <DiagramRenderer key={i} spec={d} />
                  ))}
                </div>
              )}
              {sec.formulas.map((f, idx) => (
                <div key={idx} className="formula-item">
                  {f.label && <div className="formula-item-label">{f.label}</div>}
                  <div
                    dangerouslySetInnerHTML={{
                      __html: renderLatexToHtml(f.latex, true),
                    }}
                  />
                  {f.note && (
                    <div className="formula-item-note">
                      <RichText text={f.note} />
                    </div>
                  )}
                </div>
              ))}
            </section>
          ))}
        </div>
      </div>
    </dialog>
  );
}
