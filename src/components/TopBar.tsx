import type { AppView, LoadedPack } from '../types/quiz';
import { IconFormula, IconKeyboard, IconMoon, IconSun } from './Icons';

interface TopBarProps {
  packs: LoadedPack[];
  activePack: LoadedPack | null;
  view: AppView;
  onSelectView: (view: AppView) => void;
  onSelectPack: (packId: string) => void;
  onOpenFormula: () => void;
  onOpenShortcuts: () => void;
  onToggleTheme: () => void;
}

export function TopBar({
  packs,
  activePack,
  view,
  onSelectView,
  onSelectPack,
  onOpenFormula,
  onOpenShortcuts,
  onToggleTheme,
}: TopBarProps) {
  const hasFormula = Boolean(activePack?.pack.formulaSheet);
  const hasCompetencies = Boolean(activePack?.pack.competencies?.length);

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button
          type="button"
          className="brand-btn"
          onClick={() => onSelectView('hub')}
          aria-label="Anar a l'inici de Quizzer"
        >
          <span className="brand-dot" aria-hidden="true" />
          <span>Quizzer</span>
        </button>

        {packs.length > 0 && activePack && (
          <>
            <span className="topbar-divider" aria-hidden="true" />
            <label htmlFor="pack-select" className="sr-only">
              Selecciona un banc de preguntes
            </label>
            <select
              id="pack-select"
              className="pack-select"
              value={activePack.pack.id}
              onChange={(e) => onSelectPack(e.target.value)}
            >
              {packs.map((lp) => (
                <option key={lp.pack.id} value={lp.pack.id}>
                  {lp.pack.title}
                </option>
              ))}
            </select>

            <nav className="segmented" aria-label="Mode de treball">
              <button
                type="button"
                className="segmented-btn"
                aria-pressed={view === 'hub'}
                onClick={() => onSelectView('hub')}
              >
                Bancs
              </button>
              {hasCompetencies && (
                <button
                  type="button"
                  className="segmented-btn"
                  aria-pressed={view === 'competencies'}
                  onClick={() => onSelectView('competencies')}
                >
                  Competències
                </button>
              )}
              <button
                type="button"
                className="segmented-btn"
                aria-pressed={view === 'study'}
                onClick={() => onSelectView('study')}
              >
                Estudi
              </button>
              <button
                type="button"
                className="segmented-btn"
                aria-pressed={view === 'exam'}
                onClick={() => onSelectView('exam')}
              >
                Simulacre
              </button>
            </nav>
          </>
        )}
      </div>

      <div className="topbar-right">
        {hasFormula && (
          <button
            type="button"
            className="btn btn-sm"
            onClick={onOpenFormula}
            title="Obrir formulari (Shift+F)"
          >
            <IconFormula />
            <span>Formulari</span>
          </button>
        )}

        <button
          type="button"
          className="btn btn-icon"
          onClick={onOpenShortcuts}
          aria-label="Dreceres de teclat"
          title="Dreceres de teclat (?)"
        >
          <IconKeyboard />
        </button>

        <button
          type="button"
          className="btn btn-icon theme-toggle"
          onClick={onToggleTheme}
          aria-label="Canviar tema clar o fosc"
          title="Canviar tema clar o fosc"
        >
          <span className="icon-sun">
            <IconMoon />
          </span>
          <span className="icon-moon">
            <IconSun />
          </span>
        </button>
      </div>
    </header>
  );
}
