import { useEffect, useMemo, useState } from 'react';
import type { PackProgress, QuizCompetency, QuizPack } from '../types/quiz';
import { renderLatexToHtml } from '../lib/katexRender';
import { RichText } from './RichText';
import { DiagramRenderer } from './DiagramRenderer';
import { IconArrowLeft, IconArrowRight, IconCheck, IconFormula } from './Icons';

type CompStatusFilter = 'all' | 'pending' | 'done';

interface CompetenciesViewProps {
  pack: QuizPack;
  progress: PackProgress;
  onToggleCompetency: (competencyId: string, checked?: boolean) => void;
  onSetTopicCompetencies: (competencyIds: string[], checked: boolean) => void;
  onPracticeTopic: (topicId: string) => void;
  onOpenFormula: (sectionId?: string) => void;
}

export function CompetenciesView({
  pack,
  progress,
  onToggleCompetency,
  onSetTopicCompetencies,
  onPracticeTopic,
  onOpenFormula,
}: CompetenciesViewProps) {
  const competencies = pack.competencies ?? [];
  const checkedMap = progress.checkedCompetencies ?? {};

  const orderedTopics = useMemo(
    () => pack.topics.filter((t) => competencies.some((c) => c.topicId === t.id)),
    [pack.topics, competencies]
  );

  const [selectedTopicId, setSelectedTopicId] = useState<string>(
    () => orderedTopics[0]?.id ?? 'all'
  );
  const [statusFilter, setStatusFilter] = useState<CompStatusFilter>('all');
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setSelectedTopicId(orderedTopics[0]?.id ?? 'all');
    setStatusFilter('all');
    setExpandedIds({});
  }, [pack.id, orderedTopics]);

  const totalCount = competencies.length;
  const doneCount = competencies.filter((c) => Boolean(checkedMap[c.id])).length;
  const pendingCount = totalCount - doneCount;
  const donePct = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;

  const visibleCompetencies = useMemo(() => {
    return competencies.filter((c) => {
      if (selectedTopicId !== 'all' && c.topicId !== selectedTopicId) return false;
      const isDone = Boolean(checkedMap[c.id]);
      if (statusFilter === 'pending' && isDone) return false;
      if (statusFilter === 'done' && !isDone) return false;
      return true;
    });
  }, [competencies, selectedTopicId, statusFilter, checkedMap]);

  const groupedSections = useMemo(() => {
    const topicsToShow =
      selectedTopicId === 'all'
        ? orderedTopics
        : orderedTopics.filter((t) => t.id === selectedTopicId);

    return topicsToShow
      .map((topic) => {
        const allInTopic = competencies.filter((c) => c.topicId === topic.id);
        const visibleInTopic = visibleCompetencies.filter((c) => c.topicId === topic.id);
        const topicDone = allInTopic.filter((c) => Boolean(checkedMap[c.id])).length;
        return { topic, allInTopic, visibleInTopic, topicDone };
      })
      .filter((g) => g.visibleInTopic.length > 0 || selectedTopicId !== 'all');
  }, [orderedTopics, selectedTopicId, competencies, visibleCompetencies, checkedMap]);

  const currentTopicIndex =
    selectedTopicId === 'all'
      ? -1
      : orderedTopics.findIndex((t) => t.id === selectedTopicId);
  const prevTopic = currentTopicIndex > 0 ? orderedTopics[currentTopicIndex - 1] : null;
  const nextTopic =
    currentTopicIndex >= 0 && currentTopicIndex < orderedTopics.length - 1
      ? orderedTopics[currentTopicIndex + 1]
      : null;

  const allVisibleExpanded =
    visibleCompetencies.length > 0 && visibleCompetencies.every((c) => Boolean(expandedIds[c.id]));

  const toggleExpandAll = () => {
    const target = !allVisibleExpanded;
    setExpandedIds((prev) => {
      const next = { ...prev };
      for (const c of visibleCompetencies) {
        next[c.id] = target;
      }
      return next;
    });
  };

  const renderCompItem = (comp: QuizCompetency) => {
    const isDone = Boolean(checkedMap[comp.id]);
    const isOpen = Boolean(expandedIds[comp.id]);

    return (
      <article
        key={comp.id}
        className={`comp-item ${isDone ? 'is-done' : ''}`}
      >
        <div className="comp-row-head">
          <label className="comp-check-wrap" title={isDone ? 'Desmarcar competència' : 'Marcar com a entesa'}>
            <input
              type="checkbox"
              className="comp-check"
              checked={isDone}
              onChange={(e) => onToggleCompetency(comp.id, e.target.checked)}
              aria-label={`Marcar ${comp.code}: ${comp.title}`}
            />
          </label>

          <div className="comp-head-body">
            <div className="comp-title-line">
              <span className="q-badge">{comp.code}</span>
              <h3 className="comp-title">
                <RichText text={comp.title} />
              </h3>
            </div>
            <p className="comp-summary">
              <RichText text={comp.summary} />
            </p>
          </div>
        </div>

        <details
          className="comp-details"
          open={isOpen}
          onToggle={(e) => {
            const nextOpen = (e.currentTarget as HTMLDetailsElement).open;
            setExpandedIds((prev) =>
              prev[comp.id] === nextOpen ? prev : { ...prev, [comp.id]: nextOpen }
            );
          }}
        >
          <summary>{isOpen ? 'Amagar explicació' : 'Llegir explicació'}</summary>

          <div className="comp-body">
            <RichText text={comp.explanation} as="div" className="comp-explanation" />

            {comp.keyFormula && (
              <div
                className="comp-formula-box"
                dangerouslySetInnerHTML={{
                  __html: renderLatexToHtml(comp.keyFormula, true),
                }}
              />
            )}

            {comp.table && (
              <div className="data-table-wrap">
                <table className="data-table">
                  {comp.table.caption && <caption className="sr-only">{comp.table.caption}</caption>}
                  <thead>
                    <tr>
                      {comp.table.headers.map((h, i) => (
                        <th key={i}>
                          <RichText text={h} />
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {comp.table.rows.map((row, rIdx) => (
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

            {comp.diagram && (
              <div className="question-visual">
                <DiagramRenderer spec={comp.diagram} />
              </div>
            )}

            {comp.examTip && (
              <div className="comp-tip">
                <span className="comp-tip-label">Atenció a l’examen</span>
                <RichText text={comp.examTip} as="div" />
              </div>
            )}

            <div className="comp-actions">
              <button
                type="button"
                className={`btn btn-sm ${isDone ? '' : 'btn-primary'}`}
                onClick={() => onToggleCompetency(comp.id, !isDone)}
              >
                <IconCheck size={14} />
                <span>{isDone ? 'Entesa (desmarcar)' : 'Marcar com a entesa'}</span>
              </button>
              {comp.formulaRef && (
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => onOpenFormula(comp.formulaRef)}
                >
                  <IconFormula size={14} />
                  <span>Veure al formulari</span>
                </button>
              )}
            </div>
          </div>
        </details>
      </article>
    );
  };

  if (competencies.length === 0) {
    return (
      <div className="empty-hub">
        <h2>Aquest banc no defineix llista de competències</h2>
        <p>Pots practicar directament les preguntes des del mode Estudi o fer un Simulacre.</p>
      </div>
    );
  }

  return (
    <div className="study-layout">
      <aside className="filter-rail" aria-label="Ruta de competències">
        <div className="filter-group">
          <span className="filter-label">Progrés global</span>
          <div className="meter-block">
            <div className="meter-stats mono">
              <span>
                <strong>{doneCount}</strong> / {totalCount}
              </span>
              <span>{donePct}%</span>
            </div>
            <div
              className="meter-track"
              role="progressbar"
              aria-valuenow={donePct}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Progrés de competències"
            >
              <div className="meter-fill-ok" style={{ width: `${donePct}%` }} />
            </div>
          </div>
        </div>

        <div className="filter-group">
          <span className="filter-label">Estat</span>
          <div className="filter-list">
            {(
              [
                ['all', 'Totes', totalCount],
                ['pending', 'Pendents', pendingCount],
                ['done', 'Enteses', doneCount],
              ] as Array<[CompStatusFilter, string, number]>
            ).map(([val, label, count]) => (
              <button
                key={val}
                type="button"
                className="filter-btn"
                aria-pressed={statusFilter === val}
                onClick={() => setStatusFilter(val)}
              >
                <span>{label}</span>
                <span className="count-pill">{count}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="filter-group">
          <span className="filter-label">Ordre d’aprenentatge</span>
          <div className="filter-list">
            {orderedTopics.map((topic) => {
              const allInTopic = competencies.filter((c) => c.topicId === topic.id);
              const tDone = allInTopic.filter((c) => Boolean(checkedMap[c.id])).length;
              const isComplete = allInTopic.length > 0 && tDone === allInTopic.length;
              return (
                <button
                  key={topic.id}
                  type="button"
                  className="filter-btn"
                  aria-pressed={selectedTopicId === topic.id}
                  onClick={() => setSelectedTopicId(topic.id)}
                >
                  <span className="comp-rail-topic">
                    {isComplete && <span className="topic-done-dot" aria-hidden="true" />}
                    <span>{topic.shortTitle || topic.title}</span>
                  </span>
                  <span className={`count-pill ${isComplete ? 'count-pill-ok' : ''}`}>
                    {tDone}/{allInTopic.length}
                  </span>
                </button>
              );
            })}
            <button
              type="button"
              className="filter-btn"
              aria-pressed={selectedTopicId === 'all'}
              onClick={() => setSelectedTopicId('all')}
            >
              <span>Totes en ordre</span>
              <span className="count-pill">{totalCount}</span>
            </button>
          </div>
        </div>
      </aside>

      <section className="study-stage" aria-label="Llista de competències">
        <div className="stage-header">
          <div className="stage-progress mono">
            <span>
              <strong>{visibleCompetencies.length}</strong> competència(es) mostrada(es)
            </span>
          </div>
          <div className="question-tags">
            {visibleCompetencies.length > 0 && (
              <button type="button" className="btn btn-sm" onClick={toggleExpandAll}>
                {allVisibleExpanded ? 'Plegar totes' : 'Expandir totes'}
              </button>
            )}
          </div>
        </div>

        {groupedSections.length === 0 ? (
          <div className="empty-hub">
            <h2>Cap competència coincideix amb aquest filtre</h2>
            <p>Canvia l’estat a «Totes» per revisar la resta de conceptes d’aquest bloc.</p>
            <button type="button" className="btn" onClick={() => setStatusFilter('all')}>
              Mostrar totes les competències
            </button>
          </div>
        ) : (
          <div className="comp-groups">
            {groupedSections.map(({ topic, allInTopic, visibleInTopic, topicDone }) => {
              const allTopicDone = allInTopic.length > 0 && topicDone === allInTopic.length;
              return (
                <section key={topic.id} className="comp-group" aria-labelledby={`comp-topic-${topic.id}`}>
                  <div className="comp-group-header">
                    <div>
                      <h2 id={`comp-topic-${topic.id}`}>
                        {topic.code} · {topic.title}
                      </h2>
                      {topic.description && <p className="comp-group-desc">{topic.description}</p>}
                    </div>
                    <div className="comp-group-actions">
                      <span className="q-badge mono">
                        {topicDone}/{allInTopic.length} enteses
                      </span>
                      <button
                        type="button"
                        className="btn btn-sm btn-ghost"
                        onClick={() =>
                          onSetTopicCompetencies(
                            allInTopic.map((c) => c.id),
                            !allTopicDone
                          )
                        }
                      >
                        {allTopicDone ? 'Desmarcar bloc' : 'Marcar tot'}
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm"
                        onClick={() => onPracticeTopic(topic.id)}
                      >
                        <span>Practicar aquest bloc</span>
                        <IconArrowRight size={14} />
                      </button>
                    </div>
                  </div>

                  {visibleInTopic.length === 0 ? (
                    <div className="comp-empty-inline">
                      <span>
                        {statusFilter === 'pending'
                          ? 'Ja has marcat totes les competències d’aquest bloc.'
                          : 'Encara no has marcat cap competència d’aquest bloc.'}
                      </span>
                      <button type="button" className="btn btn-sm" onClick={() => setStatusFilter('all')}>
                        Veure-les totes
                      </button>
                    </div>
                  ) : (
                    <div className="comp-list">{visibleInTopic.map(renderCompItem)}</div>
                  )}
                </section>
              );
            })}
          </div>
        )}

        {selectedTopicId !== 'all' && (
          <div className="stage-nav">
            <button
              type="button"
              className="btn"
              disabled={!prevTopic}
              onClick={() => prevTopic && setSelectedTopicId(prevTopic.id)}
            >
              <IconArrowLeft />
              <span>{prevTopic ? prevTopic.shortTitle : 'Primer bloc'}</span>
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => onPracticeTopic(selectedTopicId)}
            >
              <span>Practicar preguntes d’aquest bloc</span>
              <IconArrowRight />
            </button>
            <button
              type="button"
              className="btn"
              disabled={!nextTopic}
              onClick={() => nextTopic && setSelectedTopicId(nextTopic.id)}
            >
              <span>{nextTopic ? nextTopic.shortTitle : 'Últim bloc'}</span>
              <IconArrowRight />
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
