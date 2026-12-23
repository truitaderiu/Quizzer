import type { LoadedPack, PackProgress } from '../types/quiz';
import { downloadTemplateJson } from '../lib/templatePack';
import { IconDownload, IconTrash, IconUpload } from './Icons';

interface QuizHubProps {
  packs: LoadedPack[];
  progressMap: Record<string, PackProgress>;
  onStartCompetencies: (packId: string) => void;
  onStartStudy: (packId: string) => void;
  onStartExam: (packId: string) => void;
  onOpenImport: () => void;
  onDeleteImported: (packId: string) => void;
  onResetProgress: (packId: string) => void;
}

function formatExpiry(iso: string): string {
  try {
    const dt = new Date(iso);
    return new Intl.DateTimeFormat('ca-ES', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    }).format(dt);
  } catch {
    return iso;
  }
}

export function QuizHub({
  packs,
  progressMap,
  onStartCompetencies,
  onStartStudy,
  onStartExam,
  onOpenImport,
  onDeleteImported,
  onResetProgress,
}: QuizHubProps) {
  const recentHistory = packs
    .flatMap((lp) =>
      (progressMap[lp.pack.id]?.examHistory ?? []).map((h) => ({
        ...h,
        packTitle: lp.pack.title,
      }))
    )
    .sort((a, b) => Date.parse(b.date) - Date.parse(a.date))
    .slice(0, 8);

  return (
    <section aria-labelledby="hub-heading">
      <div className="hub-header">
        <div>
          <h1 id="hub-heading">Bancs de preguntes</h1>
          <p>
            Entrenament interactiu amb feedback immediat opció per opció i simulacres cronometrats amb
            penalització configurable.
          </p>
        </div>
        <div className="hub-actions">
          <button type="button" className="btn btn-sm" onClick={downloadTemplateJson}>
            <IconDownload />
            <span>Descarregar plantilla</span>
          </button>
          <button type="button" className="btn btn-sm btn-primary" onClick={onOpenImport}>
            <IconUpload />
            <span>Importar JSON</span>
          </button>
        </div>
      </div>

      {packs.length === 0 ? (
        <div className="empty-hub">
          <h2>Cap banc actiu en aquest moment</h2>
          <p>
            L’aplicació està neta i preparada per carregar nous qüestionaris en format JSON. No es guarda cap
            contingut anterior.
          </p>
          <ol className="empty-hub-steps">
            <li>
              <strong>Opció ràpida al navegador:</strong> fes clic a «Importar JSON» per enganxar o arrossegar un
              fitxer <code className="inline-code">.json</code> (es desa només localment al teu dispositiu).
            </li>
            <li>
              <strong>Opció permanent al repositori:</strong> afegeix una carpeta{' '}
              <code className="inline-code">src/data/quizzes/&lt;id&gt;/pack.json</code> i fes push a GitHub; el
              desplegament la detectarà automàticament.
            </li>
          </ol>
          <div className="hub-actions">
            <button type="button" className="btn btn-primary" onClick={onOpenImport}>
              <IconUpload />
              <span>Importar un quiz JSON</span>
            </button>
            <button type="button" className="btn" onClick={downloadTemplateJson}>
              <IconDownload />
              <span>Descarregar plantilla .json</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="pack-list">
          {packs.map(({ pack, source }) => {
            const prog = progressMap[pack.id] ?? { questions: {}, checkedCompetencies: {}, examHistory: [] };
            const total = pack.questions.length;
            const tfCount = pack.questions.filter((q) => q.type === 'tf').length;
            const mcqCount = pack.questions.filter((q) => q.type === 'mcq').length;
            const compList = pack.competencies ?? [];
            const compDone = compList.filter((c) => Boolean(prog.checkedCompetencies?.[c.id])).length;
            const okCount = Object.values(prog.questions).filter((x) => x.status === 'correct').length;
            const errCount = Object.values(prog.questions).filter((x) => x.status === 'wrong').length;
            const okPct = total > 0 ? Math.round((okCount / total) * 100) : 0;
            const errPct = total > 0 ? Math.round((errCount / total) * 100) : 0;

            return (
              <article key={pack.id} className="pack-row">
                <div className="pack-row-main">
                  <h2>{pack.title}</h2>
                  {pack.subtitle && <p className="pack-subtitle">{pack.subtitle}</p>}
                  <p className="pack-desc">{pack.description}</p>
                  <div className="pack-meta-line">
                    <span className="pack-tag mono">{total} preguntes</span>
                    <span className="pack-tag mono">{tfCount} V/F</span>
                    <span className="pack-tag mono">{mcqCount} MCQ</span>
                    {compList.length > 0 && (
                      <span className="pack-tag mono">
                        {compDone}/{compList.length} competències
                      </span>
                    )}
                    <span className="pack-tag mono">{pack.topics.length} blocs</span>
                    {source === 'imported' && <span className="pack-tag">Importat localment</span>}
                    {pack.expiresAt && (
                      <span className="pack-tag pack-tag-expiry mono">
                        Auto-esborrat: {formatExpiry(pack.expiresAt)}
                      </span>
                    )}
                  </div>
                </div>

                <div className="meter-block">
                  <div className="meter-stats mono">
                    <span>{okCount} encertades ({okPct}%)</span>
                    <span>{errCount} pendents de repàs</span>
                  </div>
                  <div
                    className="meter-track"
                    role="progressbar"
                    aria-valuenow={okPct}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label={`Domini de ${pack.title}`}
                  >
                    <div className="meter-fill-ok" style={{ width: `${okPct}%` }} />
                    <div className="meter-fill-err" style={{ width: `${errPct}%` }} />
                  </div>
                  <div className="meter-stats mono">
                    <span>{total - okCount - errCount} sense respondre</span>
                    <span>{prog.examHistory.length} simulacres fets</span>
                  </div>
                </div>

                <div className="pack-row-actions">
                  <button type="button" className="btn btn-primary" onClick={() => onStartStudy(pack.id)}>
                    Estudiar
                  </button>
                  {compList.length > 0 && (
                    <button type="button" className="btn" onClick={() => onStartCompetencies(pack.id)}>
                      Competències ({compDone}/{compList.length})
                    </button>
                  )}
                  <button type="button" className="btn" onClick={() => onStartExam(pack.id)}>
                    Simulacre ({pack.examConfig.durationMinutes} min)
                  </button>
                  <div className="pack-row-secondary">
                    {(okCount > 0 || errCount > 0 || compDone > 0 || prog.examHistory.length > 0) && (
                      <button
                        type="button"
                        className="btn btn-sm btn-ghost"
                        onClick={() => onResetProgress(pack.id)}
                      >
                        Reiniciar progrés
                      </button>
                    )}
                    {source === 'imported' && (
                      <button
                        type="button"
                        className="btn btn-sm btn-danger"
                        onClick={() => onDeleteImported(pack.id)}
                        aria-label={`Eliminar ${pack.title}`}
                      >
                        <IconTrash />
                        <span>Eliminar</span>
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {recentHistory.length > 0 && (
        <div className="history-section">
          <h2>Últims simulacres</h2>
          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Data</th>
                  <th>Banc</th>
                  <th>Nota</th>
                  <th>Desglossament</th>
                  <th>Temps</th>
                </tr>
              </thead>
              <tbody>
                {recentHistory.map((item) => (
                  <tr key={item.id}>
                    <td className="mono">{formatExpiry(item.date)}</td>
                    <td>{item.packTitle}</td>
                    <td className="mono">
                      <strong>
                        {item.totalScore.toFixed(2)} / {item.maxScore.toFixed(0)}
                      </strong>
                    </td>
                    <td className="mono">
                      {item.sectionScores.map((s) => `${s.score.toFixed(2)}/${s.maxScore.toFixed(0)}`).join(' · ')}
                    </td>
                    <td className="mono">
                      {Math.floor(item.durationSeconds / 60)}m {String(item.durationSeconds % 60).padStart(2, '0')}s
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}
