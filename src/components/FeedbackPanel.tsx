import type { QuizQuestion } from '../types/quiz';
import { RichText } from './RichText';
import { IconFormula } from './Icons';

interface FeedbackPanelProps {
  question: QuizQuestion;
  chosenOptionId?: string;
  onOpenFormula?: (sectionId?: string) => void;
  defaultOpenBreakdown?: boolean;
}

export function FeedbackPanel({
  question,
  chosenOptionId,
  onOpenFormula,
  defaultOpenBreakdown = true,
}: FeedbackPanelProps) {
  const isBlank = !chosenOptionId;
  const isCorrect = chosenOptionId === question.correctOptionId;
  const correctOpt = question.options.find((o) => o.id === question.correctOptionId);
  const chosenOpt = chosenOptionId ? question.options.find((o) => o.id === chosenOptionId) : undefined;
  const verdictClass = isBlank ? 'is-blank' : isCorrect ? 'is-ok' : 'is-err';

  return (
    <div className="feedback-panel" role="status" aria-live="polite">
      <div className={`feedback-verdict ${verdictClass}`}>
        <span>
          {isBlank
            ? `En blanc — Correcta: ${correctOpt?.label ?? question.correctOptionId}`
            : isCorrect
              ? `Correcta (${correctOpt?.label ?? ''})`
              : `Incorrecta — Vas marcar ${chosenOpt?.label ?? chosenOptionId}, correcta: ${correctOpt?.label ?? ''}`}
        </span>
        {question.formulaRef && onOpenFormula && (
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => onOpenFormula(question.formulaRef)}
          >
            <IconFormula />
            <span>Veure al formulari</span>
          </button>
        )}
      </div>

      <div className="feedback-body">
        {!isBlank && !isCorrect && chosenOpt && question.optionExplanations[chosenOpt.id] && (
          <div className="feedback-callout">
            <h4>Per què la teva resposta ({chosenOpt.label}) no és correcta</h4>
            <RichText text={question.optionExplanations[chosenOpt.id]} as="div" />
          </div>
        )}

        <div className="feedback-section">
          <h4>{isCorrect ? 'Per què és correcta' : 'Explicació i resolució'}</h4>
          <RichText text={question.explanation} as="div" className="feedback-text" />
        </div>

        <details className="option-breakdown" open={defaultOpenBreakdown}>
          <summary>Anàlisi de totes les opcions ({question.options.length})</summary>
          <div className="option-breakdown-list">
            {question.options.map((opt) => {
              const isOptCorrect = opt.id === question.correctOptionId;
              const isChosenWrong = opt.id === chosenOptionId && !isOptCorrect;
              const rowClass = isOptCorrect
                ? 'is-correct'
                : isChosenWrong
                  ? 'is-chosen-wrong'
                  : '';
              return (
                <div key={opt.id} className={`breakdown-item ${rowClass}`}>
                  <span className="option-key">{opt.label}</span>
                  <div>
                    <RichText text={opt.text} as="div" />
                    <div style={{ marginTop: '0.25rem', color: 'var(--ink-secondary)' }}>
                      <RichText text={question.optionExplanations[opt.id] ?? ''} />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </details>
      </div>
    </div>
  );
}
