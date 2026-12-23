import type { QuizQuestion, QuizTopic } from '../types/quiz';
import { RichText } from './RichText';
import { DiagramRenderer } from './DiagramRenderer';
import { IconFlag } from './Icons';

interface QuestionCardProps {
  question: QuizQuestion;
  topic?: QuizTopic;
  questionNumber?: number;
  chosenOptionId?: string;
  mode: 'study' | 'exam' | 'review';
  flagged?: boolean;
  onToggleFlag?: () => void;
  onSelectOption: (optionId: string) => void;
  onClearAnswer?: () => void;
}

export function QuestionCard({
  question,
  topic,
  questionNumber,
  chosenOptionId,
  mode,
  flagged = false,
  onToggleFlag,
  onSelectOption,
  onClearAnswer,
}: QuestionCardProps) {
  const locked = mode === 'review' || (mode === 'study' && Boolean(chosenOptionId));
  const isTF = question.type === 'tf';

  return (
    <article className="question-card">
      <div className="question-meta">
        <div className="question-tags">
          {questionNumber !== undefined && (
            <span className="q-badge">#{String(questionNumber).padStart(2, '0')}</span>
          )}
          {topic && <span className="q-badge">{topic.shortTitle || topic.title}</span>}
          <span className="q-badge">{isTF ? 'V / F' : `${question.options.length} opcions`}</span>
          {question.source && <span className="q-badge">{question.source}</span>}
        </div>
        <div className="question-tags">
          {mode === 'exam' && chosenOptionId && onClearAnswer && (
            <button type="button" className="btn btn-sm btn-ghost" onClick={onClearAnswer}>
              Deixar en blanc
            </button>
          )}
          {mode === 'exam' && onToggleFlag && (
            <button
              type="button"
              className={`btn btn-sm ${flagged ? 'btn-danger' : ''}`}
              onClick={onToggleFlag}
              aria-pressed={flagged}
            >
              <IconFlag filled={flagged} />
              <span>{flagged ? 'Marcada' : 'Revisar'}</span>
            </button>
          )}
        </div>
      </div>

      <RichText text={question.prompt} as="div" className="question-prompt" />

      {question.table && (
        <div className="data-table-wrap">
          <table className="data-table">
            {question.table.caption && <caption className="sr-only">{question.table.caption}</caption>}
            <thead>
              <tr>
                {question.table.headers.map((h, i) => (
                  <th key={i}>
                    <RichText text={h} />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {question.table.rows.map((row, rIdx) => (
                <tr key={rIdx}>
                  {row.map((cell, cIdx) => (
                    <td key={cIdx} className="mono">
                      <RichText text={cell} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {question.diagram && (
        <div className="question-visual">
          <DiagramRenderer spec={question.diagram} />
        </div>
      )}

      <div
        className={isTF ? 'options-grid-tf' : 'options-list'}
        role="group"
        aria-label="Opcions de resposta"
      >
        {question.options.map((opt) => {
          const isChosen = opt.id === chosenOptionId;
          const isRight = opt.id === question.correctOptionId;

          let stateClass = '';
          let tag = '';
          if (locked) {
            if (isRight) {
              stateClass = 'is-correct';
              tag = isChosen ? 'Encert' : 'Correcta';
            } else if (isChosen) {
              stateClass = 'is-wrong';
              tag = 'Error';
            } else {
              stateClass = 'is-dimmed';
            }
          } else if (isChosen) {
            stateClass = 'is-selected';
            tag = 'Marcada';
          }

          return (
            <button
              key={opt.id}
              type="button"
              className={`option-btn ${stateClass}`}
              disabled={locked}
              aria-pressed={isChosen}
              onClick={() => onSelectOption(opt.id)}
            >
              <span className="option-key">{opt.label}</span>
              <span className="option-body">
                <RichText text={opt.text} />
              </span>
              {tag && <span className="option-state-tag">{tag}</span>}
            </button>
          );
        })}
      </div>
    </article>
  );
}
