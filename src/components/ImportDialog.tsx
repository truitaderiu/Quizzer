import { useEffect, useRef, useState } from 'react';
import type { QuizPack } from '../types/quiz';
import { validatePackObject } from '../lib/validation';
import { downloadTemplateJson } from '../lib/templatePack';
import { IconClose, IconDownload } from './Icons';

interface ImportDialogProps {
  open: boolean;
  onClose: () => void;
  onImport: (pack: QuizPack) => void;
}

export function ImportDialog({ open, onClose, onImport }: ImportDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [rawText, setRawText] = useState('');
  const [errors, setErrors] = useState<string[]>([]);
  const [dragOver, setDragOver] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open) {
      setErrors([]);
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open]);

  const handleFile = async (file: File) => {
    setErrors([]);
    try {
      const text = await file.text();
      setRawText(text);
    } catch {
      setErrors(['No s’ha pogut llegir el fitxer seleccionat.']);
    }
  };

  const handleValidateAndSave = () => {
    setErrors([]);
    let parsed: unknown;
    try {
      parsed = JSON.parse(rawText);
    } catch (err) {
      setErrors([`JSON no vàlid: ${(err as Error).message}`]);
      return;
    }
    const result = validatePackObject(parsed);
    if (!result.valid) {
      setErrors(result.errors);
      return;
    }
    onImport(result.pack);
    setRawText('');
    dialogRef.current?.close();
  };

  return (
    <dialog
      ref={dialogRef}
      closedby="any"
      aria-labelledby="import-dialog-title"
      onClose={onClose}
    >
      <div className="dialog-header">
        <h1 id="import-dialog-title">Importar pack JSON</h1>
        <button
          type="button"
          className="btn btn-icon btn-ghost"
          onClick={() => dialogRef.current?.close()}
          aria-label="Tancar"
        >
          <IconClose />
        </button>
      </div>

      <div className="dialog-body">
        <p style={{ fontSize: 'var(--text-sm)', color: 'var(--ink-secondary)' }}>
          Afegeix un nou qüestionari en format JSON. Es valida automàticament i es desa només al navegador
          (<code className="inline-code">localStorage</code>).
        </p>

        <div
          className={`dropzone ${dragOver ? 'is-dragover' : ''}`}
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            const file = e.dataTransfer.files[0];
            if (file) void handleFile(file);
          }}
        >
          <p>Arrossega aquí un fitxer <code className="inline-code">.json</code> o selecciona’l:</p>
          <div style={{ marginTop: '0.75rem', display: 'flex', justifyContent: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-sm" onClick={() => fileInputRef.current?.click()}>
              Triar fitxer
            </button>
            <button type="button" className="btn btn-sm btn-ghost" onClick={downloadTemplateJson}>
              <IconDownload />
              <span>Plantilla .json</span>
            </button>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            hidden
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void handleFile(file);
            }}
          />
        </div>

        <label htmlFor="json-import-area" className="filter-label">
          O enganxa el contingut JSON
        </label>
        <textarea
          id="json-import-area"
          className="json-textarea"
          value={rawText}
          onChange={(e) => setRawText(e.target.value)}
          placeholder='{"schemaVersion": 1, "id": "el-meu-quiz", ...}'
          spellCheck={false}
          autoFocus
        />

        {errors.length > 0 && (
          <ul className="error-list" role="alert">
            {errors.map((err, i) => (
              <li key={i}>{err}</li>
            ))}
          </ul>
        )}
      </div>

      <div className="dialog-footer">
        <button type="button" className="btn" onClick={() => dialogRef.current?.close()}>
          Cancel·lar
        </button>
        <button
          type="button"
          className="btn btn-primary"
          disabled={rawText.trim().length === 0}
          onClick={handleValidateAndSave}
        >
          Validar i importar
        </button>
      </div>
    </dialog>
  );
}
