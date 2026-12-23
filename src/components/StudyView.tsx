import { useEffect, useMemo, useState } from 'react';
import type { PackProgress, QuestionType, QuizPack, QuizQuestion } from '../types/quiz';
import { QuestionCard } from './QuestionCard';
import { FeedbackPanel } from './FeedbackPanel';
import { IconArrowLeft, IconArrowRight } from './Icons';

type StatusFilter = 'all' | 'pending' | 'wrong' | 'correct';
type TypeFilter = 'all' | QuestionType;

interface StudyViewProps {
  pack: QuizPack;
  progress: PackProgress;
  initialStatusFilter?: StatusFilter;
  initialTopicFilter?: string;
  onRecordAnswer: (questionId: string, optionId: string, isCorrect: boolean) => void;
  onOpenFormula: (sectionId?: string) => void;
  isOverlayOpen: boolean;
}

function deterministicShuffle<T>(arr: T[], seed: number): T[] {
  const out = [...arr];
  let s = seed;
  for (let i = out.length - 1; i > 0; i--) {
    s = (s * 1664525 + 1013904223) >>> 0;
    const j = s % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function StudyView({
  pack,
  progress,
  initialStatusFilter = 'all',
  initialTopicFilter = 'all',
  onRecordAnswer,
  onOpenFormula,
  isOverlayOpen,
}: StudyViewProps) {
  const [topicFilter, setTopicFilter] = useState<string>(initialTopicFilter);
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>(initialStatusFilter);
  const [shuffleEnabled, setShuffleEnabled] = useState(false);
  const [shuffleSeed, setShuffleSeed] = useState(1);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [sessionAnswers, setSessionAnswers] = useState<Record<string, string>>({});

  useEffect(() => {
    setStatusFilter(initialStatusFilter);
    setTopicFilter(initialTopicFilter);
    setCurrentIndex(0);
  }, [initialStatusFilter, initialTopicFilter, pack.id]);

  // Reset local answers on pack switch
  useEffect(() => {
    setSessionAnswers({});
    setCurrentIndex(0);
    setTypeFilter('all');
  }, [pack.id]);

  // Keep a frozen queue of IDs per filter combo so answering in "wrong"/"pending" queue
  // doesn't immediately yank the question out before the user reads the feedback!
  const filteredIds = useMemo(() => {
    const list = pack.questions.filter((q) => {
      if (topicFilter !== 'all' && q.topicId !== topicFilter) return false;
      if (typeFilter !== 'all' && q.type !== typeFilter) return false;
      if (statusFilter === 'pending') {
        if (sessionAnswers[q.id]) return true;
        return !progress.questions[q.id];
      }
      if (statusFilter === 'wrong') {
        if (sessionAnswers[q.id]) return true;
        return progress.questions[q.id]?.status === 'wrong';
      }
      if (statusFilter === 'correct') {
        if (sessionAnswers[q.id]) return true;
        return progress.questions[q.id]?.status === 'correct';
      }
      return true;
    });
    const ordered = shuffleEnabled ? deterministicShuffle(list, shuffleSeed) : list;
    return ordered.map((q) => q.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pack.id, pack.questions, topicFilter, typeFilter, statusFilter, shuffleEnabled, shuffleSeed]);

  const queue: QuizQuestion[] = useMemo(() => {
    const byId = new Map(pack.questions.map((q) => [q.id, q]));
    return filteredIds.map((id) => byId.get(id)).filter((q): q is QuizQuestion => Boolean(q));
  }, [pack.questions, filteredIds]);

  const safeIndex = Math.min(currentIndex, Math.max(0, queue.length - 1));
  const currentQuestion = queue[safeIndex];
  const currentTopic = currentQuestion
    ? pack.topics.find((t) => t.id === currentQuestion.topicId)
    : undefined;
  const chosenOptionId = currentQuestion ? sessionAnswers[currentQuestion.id] : undefined;

  const counts = useMemo(() => {
    const wrong = pack.questions.filter((q) => progress.questions[q.id]?.status === 'wrong').length;
    const correct = pack.questions.filter((q) => progress.questions[q.id]?.status === 'correct').length;
    const pending = pack.questions.length - wrong - correct;
    return { all: pack.questions.length, pending, wrong, correct };
  }, [pack.questions, progress.questions]);

  const handleSelectOption = (optionId: string) => {
    if (!currentQuestion || sessionAnswers[currentQuestion.id]) return;
    setSessionAnswers((prev) => ({ ...prev, [currentQuestion.id]: optionId }));
    onRecordAnswer(currentQuestion.id, optionId, optionId === currentQuestion.correctOptionId);
  };

  const handleRetryCurrent = () => {
    if (!currentQuestion) return;
    setSessionAnswers((prev) => {
      const next = { ...prev };
      delete next[currentQuestion.id];
      return next;
    });
  };

  const goNext = () => setCurrentIndex((i) => Math.min(queue.length - 1, i + 1));
  const goPrev = () => setCurrentIndex((i) => Math.max(0, i - 1));

  const changeFilter = (fn: () => void) => {
    setSessionAnswers({});
    setCurrentIndex(0);
    fn();
  };

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isOverlayOpen) return;
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (!currentQuestion) return;

      const key = e.key.toLowerCase();
      if (key === 'arrowright' || (key === 'enter' && chosenOptionId)) {
        if (safeIndex < queue.length - 1) {
          e.preventDefault();
          goNext();
        }
        return;
      }
      if (key === 'arrowleft') {
        if (safeIndex > 0) {
          e.preventDefault();
          goPrev();
        }
        return;
      }
      if (!chosenOptionId) {
        if (currentQuestion.type === 'tf') {
          if (key === 'v') {
            const opt = currentQuestion.options.find((o) => o.id === 'v' || o.label.toLowerCase() === 'v');
            if (opt) handleSelectOption(opt.id);
          } else if (key === 'f' && !e.shiftKey) {
            const opt = currentQuestion.options.find((o) => o.id === 'f' || o.label.toLowerCase() === 'f');
            if (opt) handleSelectOption(opt.id);
          }
        } else {
          const num = parseInt(key, 10);
          if (num >= 1 && num <= currentQuestion.options.length) {
            handleSelectOption(currentQuestion.options[num - 1].id);
          } else {
            const opt = currentQuestion.options.find((o) => o.label.toLowerCase() === key);
            if (opt) handleSelectOption(opt.id);
          }
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const progressPct = queue.length > 0 ? Math.round(((safeIndex + 1) / queue.length) * 100) : 0;

  return (
    <div className="study-layout">
      <aside className="filter-rail" aria-label="Filtres de preguntes">
        <div className="filter-group">
          <span className="filter-label">Cua d’estudi</span>
          <div className="filter-list">
            {(
              [
                ['all', 'Totes', counts.all],
                ['pending', 'Pendents', counts.pending],
                ['wrong', 'Fallades', counts.wrong],
                ['correct', 'Encertades', counts.correct],
              ] as Array<[StatusFilter, string, number]>
            ).map(([val, label, count]) => (
              <button
                key={val}
                type="button"
                className="filter-btn"
                aria-pressed={statusFilter === val}
                onClick={() => changeFilter(() => setStatusFilter(val))}
              >
                <span>{label}</span>
                <span className={`count-pill ${val === 'wrong' && count > 0 ? 'count-pill-err' : ''}`}>
                  {count}
                </span>
              </button>
            ))}
          </div>
        </div>

        <div className="filter-group">
          <span className="filter-label">Bloc / Pràctica</span>
          <div className="filter-list">
            <button
              type="button"
              className="filter-btn"
              aria-pressed={topicFilter === 'all'}
              onClick={() => changeFilter(() => setTopicFilter('all'))}
            >
              <span>Tots els blocs</span>
              <span className="count-pill">{pack.questions.length}</span>
            </button>
            {pack.topics.map((t) => {
              const tc = pack.questions.filter((q) => q.topicId === t.id).length;
              return (
                <button
                  key={t.id}
                  type="button"
                  className="filter-btn"
                  aria-pressed={topicFilter === t.id}
                  onClick={() => changeFilter(() => setTopicFilter(t.id))}
                >
                  <span>{t.shortTitle || t.title}</span>
                  <span className="count-pill">{tc}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="filter-group">
          <span className="filter-label">Format</span>
          <div className="filter-list">
            {(
              [
                ['all', 'Tots els formats'],
                ['tf', 'Vertader / Fals'],
                ['mcq', 'Problemes (test)'],
              ] as Array<[TypeFilter, string]>
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                className="filter-btn"
                aria-pressed={typeFilter === val}
                onClick={() => changeFilter(() => setTypeFilter(val))}
              >
                <span>{label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="filter-group">
          <label className="toggle-row">
            <span>Ordre aleatori</span>
            <input
              type="checkbox"
              checked={shuffleEnabled}
              onChange={(e) => {
                const next = e.target.checked;
                setShuffleEnabled(next);
                if (next) setShuffleSeed((s) => s + 1);
                setCurrentIndex(0);
              }}
            />
          </label>
          {shuffleEnabled && (
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => {
                setShuffleSeed((s) => s + 1);
                setSessionAnswers({});
                setCurrentIndex(0);
              }}
            >
              Barrejar de nou
            </button>
          )}
        </div>
      </aside>

      <section className="study-stage" aria-label="Àrea d'estudi">
        <div className="stage-header">
          <div className="stage-progress mono">
            {queue.length > 0 ? (
              <>
                <span>
                  Pregunta <strong>{safeIndex + 1}</strong> / {queue.length}
                </span>
                <div className="stage-progress-track" aria-hidden="true">
                  <div className="stage-progress-fill" style={{ width: `${progressPct}%` }} />
                </div>
              </>
            ) : (
              <span>0 preguntes en aquest filtre</span>
            )}
          </div>
          <div className="question-tags">
            {chosenOptionId && (
              <button type="button" className="btn btn-sm btn-ghost" onClick={handleRetryCurrent}>
                Tornar a intentar
              </button>
            )}
            <span className="q-badge">
              {currentQuestion?.type === 'tf' ? 'Tecles: V / F' : 'Tecles: 1–5 o A–E'}
            </span>
          </div>
        </div>

        {!currentQuestion ? (
          <div className="empty-hub">
            <h2>Cap pregunta coincideix amb aquest filtre</h2>
            <p>
              Prova de canviar de cua d’estudi (per exemple, «Totes») o de seleccionar un altre bloc temàtic.
            </p>
            <button
              type="button"
              className="btn"
              onClick={() =>
                changeFilter(() => {
                  setStatusFilter('all');
                  setTopicFilter('all');
                  setTypeFilter('all');
                })
              }
            >
              Mostrar totes les preguntes
            </button>
          </div>
        ) : (
          <>
            <QuestionCard
              question={currentQuestion}
              topic={currentTopic}
              questionNumber={safeIndex + 1}
              chosenOptionId={chosenOptionId}
              mode="study"
              onSelectOption={handleSelectOption}
            />

            {chosenOptionId && (
              <FeedbackPanel
                question={currentQuestion}
                chosenOptionId={chosenOptionId}
                onOpenFormula={onOpenFormula}
              />
            )}

            <div className="stage-nav">
              <button
                type="button"
                className="btn"
                disabled={safeIndex === 0}
                onClick={goPrev}
              >
                <IconArrowLeft />
                <span>Anterior</span>
              </button>
              <span className="stage-nav-hint">
                {chosenOptionId
                  ? 'Prem Enter o la fletxa dreta per avançar'
                  : 'Selecciona una opció per veure l’explicació'}
              </span>
              <button
                type="button"
                className={`btn ${chosenOptionId ? 'btn-primary' : ''}`}
                disabled={safeIndex >= queue.length - 1}
                onClick={goNext}
              >
                <span>Següent</span>
                <IconArrowRight />
              </button>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
