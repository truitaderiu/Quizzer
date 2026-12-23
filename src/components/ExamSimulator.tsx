import { useEffect, useMemo, useRef, useState } from 'react';
import type { PackProgress, QuizPack } from '../types/quiz';
import { generateExam, type GeneratedExam } from '../lib/examGenerator';
import { gradeExam, type GradedExamResult } from '../lib/scoring';
import { QuestionCard } from './QuestionCard';
import { FeedbackPanel } from './FeedbackPanel';
import { IconArrowLeft, IconArrowRight, IconClose } from './Icons';

interface ExamSimulatorProps {
  pack: QuizPack;
  progress: PackProgress;
  onCompleteExam: (
    result: GradedExamResult,
    durationSeconds: number,
    questionResults: Array<{ questionId: string; optionId: string; isCorrect: boolean }>,
    missedIds: string[]
  ) => void;
  onReviewMissedInStudy: () => void;
  onOpenFormula: (sectionId?: string) => void;
  isOverlayOpen: boolean;
}

type ExamPhase = 'briefing' | 'running' | 'review';

function formatTimer(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

export function ExamSimulator({
  pack,
  progress,
  onCompleteExam,
  onReviewMissedInStudy,
  onOpenFormula,
  isOverlayOpen,
}: ExamSimulatorProps) {
  const [phase, setPhase] = useState<ExamPhase>('briefing');
  const [exam, setExam] = useState<GeneratedExam | null>(null);
  const [answers, setAnswers] = useState<Record<string, string | undefined>>({});
  const [flags, setFlags] = useState<Record<string, boolean>>({});
  const [currentIdx, setCurrentIdx] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(pack.examConfig.durationMinutes * 60);
  const [graded, setGraded] = useState<GradedExamResult | null>(null);
  const [reviewOnlyWrong, setReviewOnlyWrong] = useState(false);

  const confirmDialogRef = useRef<HTMLDialogElement>(null);
  const startTimeRef = useRef<number>(0);

  // Reset if active pack changes
  useEffect(() => {
    setPhase('briefing');
    setExam(null);
    setAnswers({});
    setFlags({});
    setCurrentIdx(0);
    setGraded(null);
    setSecondsLeft(pack.examConfig.durationMinutes * 60);
  }, [pack.id, pack.examConfig.durationMinutes]);

  const finishExam = useMemo(() => {
    return (currentExam: GeneratedExam, currentAnswers: Record<string, string | undefined>) => {
      const result = gradeExam(pack.examConfig, currentExam.sectionQuestions, currentAnswers);
      const elapsed = Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000));
      const questionResults: Array<{ questionId: string; optionId: string; isCorrect: boolean }> = [];
      const missedIds: string[] = [];

      for (const item of currentExam.orderedQuestions) {
        const picked = currentAnswers[item.question.id];
        if (!picked) {
          missedIds.push(item.question.id);
          continue;
        }
        const ok = picked === item.question.correctOptionId;
        questionResults.push({ questionId: item.question.id, optionId: picked, isCorrect: ok });
        if (!ok) missedIds.push(item.question.id);
      }

      setGraded(result);
      setPhase('review');
      setReviewOnlyWrong(false);
      confirmDialogRef.current?.close();
      onCompleteExam(result, elapsed, questionResults, missedIds);
    };
  }, [onCompleteExam, pack.examConfig]);

  // Countdown timer
  useEffect(() => {
    if (phase !== 'running' || !exam) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          finishExam(exam, answers);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [phase, exam, answers, finishExam]);

  const startNewExam = () => {
    const generated = generateExam(pack, progress);
    setExam(generated);
    setAnswers({});
    setFlags({});
    setCurrentIdx(0);
    setGraded(null);
    setSecondsLeft(pack.examConfig.durationMinutes * 60);
    startTimeRef.current = Date.now();
    setPhase('running');
  };

  const ordered = exam?.orderedQuestions ?? [];
  const activeEntry = ordered[currentIdx];
  const activeTopic = activeEntry
    ? pack.topics.find((t) => t.id === activeEntry.question.topicId)
    : undefined;

  const answeredCount = ordered.filter((x) => Boolean(answers[x.question.id])).length;
  const blankCount = ordered.length - answeredCount;
  const flaggedCount = ordered.filter((x) => flags[x.question.id]).length;

  // Keyboard shortcuts during running exam
  useEffect(() => {
    if (phase !== 'running' || !activeEntry) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (isOverlayOpen || confirmDialogRef.current?.open) return;
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      const q = activeEntry.question;
      const key = e.key.toLowerCase();
      if (key === 'arrowright') {
        e.preventDefault();
        setCurrentIdx((i) => Math.min(ordered.length - 1, i + 1));
        return;
      }
      if (key === 'arrowleft') {
        e.preventDefault();
        setCurrentIdx((i) => Math.max(0, i - 1));
        return;
      }
      if (key === 'backspace' || key === 'delete') {
        setAnswers((prev) => ({ ...prev, [q.id]: undefined }));
        return;
      }
      if (q.type === 'tf') {
        if (key === 'v') {
          const opt = q.options.find((o) => o.id === 'v' || o.label.toLowerCase() === 'v');
          if (opt) setAnswers((prev) => ({ ...prev, [q.id]: prev[q.id] === opt.id ? undefined : opt.id }));
        } else if (key === 'f' && !e.shiftKey) {
          const opt = q.options.find((o) => o.id === 'f' || o.label.toLowerCase() === 'f');
          if (opt) setAnswers((prev) => ({ ...prev, [q.id]: prev[q.id] === opt.id ? undefined : opt.id }));
        }
      } else {
        const num = parseInt(key, 10);
        if (num >= 1 && num <= q.options.length) {
          const opt = q.options[num - 1];
          setAnswers((prev) => ({ ...prev, [q.id]: prev[q.id] === opt.id ? undefined : opt.id }));
        } else {
          const opt = q.options.find((o) => o.label.toLowerCase() === key);
          if (opt) setAnswers((prev) => ({ ...prev, [q.id]: prev[q.id] === opt.id ? undefined : opt.id }));
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [phase, activeEntry, isOverlayOpen, ordered.length]);

  if (phase === 'briefing') {
    const totalExamQuestions = pack.examConfig.sections.reduce((s, x) => s + x.count, 0);
    return (
      <section className="exam-briefing" aria-labelledby="exam-briefing-title">
        <h1 id="exam-briefing-title">{pack.examConfig.title}</h1>
        <p style={{ color: 'var(--ink-secondary)', fontSize: 'var(--text-sm)', maxWidth: '62ch' }}>
          Generació estratificada que prioritza preguntes no vistes i equilibra tots els blocs del banc. Les
          respostes en blanc no penalitzen; pots fer clic de nou sobre una opció marcada per deixar-la en blanc.
        </p>

        <div className="exam-spec-grid">
          <div className="exam-spec-cell">
            <span>Durada</span>
            <strong>{pack.examConfig.durationMinutes} min</strong>
          </div>
          <div className="exam-spec-cell">
            <span>Preguntes totals</span>
            <strong>{totalExamQuestions}</strong>
          </div>
          <div className="exam-spec-cell">
            <span>Nota màxima</span>
            <strong>{pack.examConfig.maxScore.toFixed(1)}</strong>
          </div>
          <div className="exam-spec-cell">
            <span>Banc disponible</span>
            <strong>{pack.questions.length}</strong>
          </div>
        </div>

        <div className="data-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Secció</th>
                <th>Preguntes</th>
                <th>Pes</th>
                <th>Penalització / error</th>
              </tr>
            </thead>
            <tbody>
              {pack.examConfig.sections.map((sec) => (
                <tr key={sec.id}>
                  <td>
                    <strong>{sec.title}</strong>
                    {sec.description && (
                      <div style={{ fontSize: 'var(--text-xs)', color: 'var(--ink-muted)' }}>
                        {sec.description}
                      </div>
                    )}
                  </td>
                  <td className="mono">{sec.count}</td>
                  <td className="mono">{Math.round(sec.weight * 100)}%</td>
                  <td className="mono">
                    {sec.penaltyFactor === 0
                      ? '0'
                      : `−${sec.penaltyFactor === 1 ? '1' : sec.penaltyFactor === 0.25 ? '1/4' : sec.penaltyFactor} correcta`}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {pack.examConfig.notes && pack.examConfig.notes.length > 0 && (
          <ul className="exam-notes">
            {pack.examConfig.notes.map((n, i) => (
              <li key={i}>{n}</li>
            ))}
          </ul>
        )}

        <div style={{ display: 'flex', gap: 'var(--space-3)', flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-primary" onClick={startNewExam}>
            Començar simulacre
          </button>
          {pack.formulaSheet && (
            <button type="button" className="btn" onClick={() => onOpenFormula()}>
              Revisar formulari abans
            </button>
          )}
        </div>
      </section>
    );
  }

  if (phase === 'review' && exam && graded) {
    const passed = graded.totalScore >= graded.maxScore / 2;
    const reviewList = reviewOnlyWrong
      ? exam.orderedQuestions.filter((item) => answers[item.question.id] !== item.question.correctOptionId)
      : exam.orderedQuestions;

    return (
      <section aria-labelledby="exam-result-title">
        <div className="exam-result-summary">
          <div className="score-headline">
            <div>
              <h1 id="exam-result-title" style={{ fontSize: 'var(--text-xl)' }}>
                Resultat del simulacre
              </h1>
              <p style={{ color: 'var(--ink-secondary)', fontSize: 'var(--text-sm)', marginTop: '0.25rem' }}>
                {graded.correctTotal} encerts · {graded.wrongTotal} errors · {graded.blankTotal} en blanc
              </p>
            </div>
            <div className={`score-big ${passed ? 'is-pass' : 'is-fail'}`}>
              {graded.totalScore.toFixed(2)}{' '}
              <span style={{ fontSize: '1.1rem', color: 'var(--ink-muted)' }}>/ {graded.maxScore.toFixed(2)}</span>
            </div>
          </div>

          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Part</th>
                  <th>Encerts</th>
                  <th>Errors</th>
                  <th>En blanc</th>
                  <th>Penalització</th>
                  <th>Puntuació</th>
                </tr>
              </thead>
              <tbody>
                {graded.sections.map((s) => (
                  <tr key={s.sectionId}>
                    <td>{s.title}</td>
                    <td className="mono">{s.correct}</td>
                    <td className="mono">{s.wrong}</td>
                    <td className="mono">{s.blank}</td>
                    <td className="mono">−{s.penaltyApplied.toFixed(2)}</td>
                    <td className="mono">
                      <strong>
                        {s.score.toFixed(2)} / {s.maxScore.toFixed(2)}
                      </strong>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div style={{ display: 'flex', gap: 'var(--space-2)', flexWrap: 'wrap', alignItems: 'center' }}>
            <button type="button" className="btn btn-primary" onClick={startNewExam}>
              Nou simulacre
            </button>
            {graded.wrongTotal > 0 && (
              <button type="button" className="btn" onClick={onReviewMissedInStudy}>
                Repassar fallades en mode Estudi
              </button>
            )}
            <label className="toggle-row" style={{ marginLeft: 'auto' }}>
              <span>Només errors i en blanc</span>
              <input
                type="checkbox"
                checked={reviewOnlyWrong}
                onChange={(e) => setReviewOnlyWrong(e.target.checked)}
              />
            </label>
          </div>
        </div>

        <div className="review-list">
          {reviewList.map((item) => {
            const globalNumber = exam.orderedQuestions.findIndex((x) => x.question.id === item.question.id) + 1;
            const topic = pack.topics.find((t) => t.id === item.question.topicId);
            const picked = answers[item.question.id];
            return (
              <div key={item.question.id} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
                <QuestionCard
                  question={item.question}
                  topic={topic}
                  questionNumber={globalNumber}
                  chosenOptionId={picked}
                  mode="review"
                  onSelectOption={() => {}}
                />
                <FeedbackPanel
                  question={item.question}
                  chosenOptionId={picked}
                  onOpenFormula={onOpenFormula}
                  defaultOpenBreakdown={picked !== item.question.correctOptionId}
                />
              </div>
            );
          })}
        </div>
      </section>
    );
  }

  // Running exam view
  return (
    <>
      <div className="exam-layout">
        <aside className="exam-rail" aria-label="Navegació del simulacre">
          <div className={`timer-readout ${secondsLeft < 600 ? 'is-low' : ''}`}>
            <span style={{ fontSize: 'var(--text-xs)', fontWeight: 600 }}>TEMPS</span>
            <span className="timer-value" aria-live="off">
              {formatTimer(secondsLeft)}
            </span>
          </div>

          <div className="meter-stats mono">
            <span>{answeredCount} respostes</span>
            <span>{blankCount} en blanc</span>
          </div>

          {pack.examConfig.sections.map((sec) => {
            const items = ordered
              .map((entry, idx) => ({ entry, idx }))
              .filter(({ entry }) => entry.sectionId === sec.id);
            return (
              <div key={sec.id}>
                <div className="matrix-section-title">{sec.title}</div>
                <div className="matrix-grid">
                  {items.map(({ entry, idx }) => {
                    const isAnswered = Boolean(answers[entry.question.id]);
                    const isFlagged = Boolean(flags[entry.question.id]);
                    const isCurrent = idx === currentIdx;
                    return (
                      <button
                        key={entry.question.id}
                        type="button"
                        className={`matrix-cell ${isAnswered ? 'is-answered' : ''} ${isCurrent ? 'is-current' : ''} ${isFlagged ? 'is-flagged' : ''}`}
                        onClick={() => setCurrentIdx(idx)}
                        aria-label={`Pregunta ${idx + 1}${isAnswered ? ', resposta' : ', en blanc'}${isFlagged ? ', marcada per revisar' : ''}`}
                      >
                        {String(idx + 1).padStart(2, '0')}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}

          <div className="exam-legend">
            <span>· Punt vermell: revisar ({flaggedCount})</span>
          </div>

          <button
            type="button"
            className="btn btn-primary"
            onClick={() => confirmDialogRef.current?.showModal()}
          >
            Entregar examen
          </button>
        </aside>

        <section className="study-stage" aria-label="Pregunta del simulacre">
          {activeEntry && (
            <>
              <div className="stage-header">
                <span className="stage-progress mono">
                  {activeEntry.sectionTitle} · Pregunta <strong>{currentIdx + 1}</strong> / {ordered.length}
                </span>
                <span className="q-badge">
                  {activeEntry.question.type === 'tf' ? 'V/F · −1 per error' : 'Test · −1/4 per error'}
                </span>
              </div>

              <QuestionCard
                question={activeEntry.question}
                topic={activeTopic}
                questionNumber={currentIdx + 1}
                chosenOptionId={answers[activeEntry.question.id]}
                mode="exam"
                flagged={Boolean(flags[activeEntry.question.id])}
                onToggleFlag={() =>
                  setFlags((prev) => ({
                    ...prev,
                    [activeEntry.question.id]: !prev[activeEntry.question.id],
                  }))
                }
                onSelectOption={(optId) =>
                  setAnswers((prev) => ({
                    ...prev,
                    [activeEntry.question.id]: prev[activeEntry.question.id] === optId ? undefined : optId,
                  }))
                }
                onClearAnswer={() =>
                  setAnswers((prev) => ({ ...prev, [activeEntry.question.id]: undefined }))
                }
              />

              <div className="stage-nav">
                <button
                  type="button"
                  className="btn"
                  disabled={currentIdx === 0}
                  onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                >
                  <IconArrowLeft />
                  <span>Anterior</span>
                </button>
                <span className="stage-nav-hint">
                  Fes clic de nou a una opció per deixar-la en blanc
                </span>
                {currentIdx < ordered.length - 1 ? (
                  <button
                    type="button"
                    className="btn"
                    onClick={() => setCurrentIdx((i) => Math.min(ordered.length - 1, i + 1))}
                  >
                    <span>Següent</span>
                    <IconArrowRight />
                  </button>
                ) : (
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => confirmDialogRef.current?.showModal()}
                  >
                    Entregar examen
                  </button>
                )}
              </div>
            </>
          )}
        </section>
      </div>

      <dialog ref={confirmDialogRef} closedby="any" aria-labelledby="submit-dialog-title">
        <div className="dialog-header">
          <h1 id="submit-dialog-title">Entregar el simulacre?</h1>
          <button
            type="button"
            className="btn btn-icon btn-ghost"
            onClick={() => confirmDialogRef.current?.close()}
            aria-label="Tancar"
          >
            <IconClose />
          </button>
        </div>
        <div className="dialog-body">
          <p style={{ fontSize: 'var(--text-sm)', color: 'var(--ink-secondary)' }}>
            Has respost <strong className="mono">{answeredCount}</strong> de{' '}
            <strong className="mono">{ordered.length}</strong> preguntes.
            {blankCount > 0 && (
              <>
                {' '}
                Queden <strong className="mono">{blankCount}</strong> en blanc (0 penalització).
              </>
            )}
            {flaggedCount > 0 && (
              <>
                {' '}
                Tens <strong className="mono">{flaggedCount}</strong> marcada(es) per revisar.
              </>
            )}
          </p>
        </div>
        <div className="dialog-footer">
          <button
            type="button"
            className="btn"
            autoFocus
            onClick={() => confirmDialogRef.current?.close()}
          >
            Continuar revisant
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => exam && finishExam(exam, answers)}
          >
            Confirmar i corregir
          </button>
        </div>
      </dialog>
    </>
  );
}
