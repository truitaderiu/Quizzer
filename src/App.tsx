import { useCallback, useEffect, useState } from 'react';
import type { AppView, LoadedPack, PackProgress, QuizPack } from './types/quiz';
import { addImportedPack, loadAllActivePacks, removeImportedPack } from './lib/packLoader';
import {
  clearPackData,
  emptyProgress,
  getPackStoragePrefix,
  getStoredActivePackId,
  getStoredColorScheme,
  loadPackProgress,
  markMissedQuestionsFromExam,
  recordExamAttempt,
  recordQuestionAttempt,
  setStoredActivePackId,
  setStoredColorScheme,
  setTopicCompetencies,
  toggleCompetency,
} from './lib/storage';
import type { GradedExamResult } from './lib/scoring';
import { TopBar } from './components/TopBar';
import { QuizHub } from './components/QuizHub';
import { CompetenciesView } from './components/CompetenciesView';
import { StudyView } from './components/StudyView';
import { ExamSimulator } from './components/ExamSimulator';
import { FormulaDrawer } from './components/FormulaDrawer';
import { ImportDialog } from './components/ImportDialog';
import { ShortcutsDialog } from './components/ShortcutsDialog';
import { IconClose } from './components/Icons';

function loadProgressMap(packs: LoadedPack[]): Record<string, PackProgress> {
  const map: Record<string, PackProgress> = {};
  for (const lp of packs) {
    map[lp.pack.id] = loadPackProgress(lp.pack.id);
  }
  return map;
}

export function App() {
  const [packs, setPacks] = useState<LoadedPack[]>(() => loadAllActivePacks().packs);
  const [progressMap, setProgressMap] = useState<Record<string, PackProgress>>(() =>
    loadProgressMap(loadAllActivePacks().packs)
  );
  const [activePackId, setActivePackId] = useState<string | null>(() => {
    const initial = loadAllActivePacks().packs;
    const stored = getStoredActivePackId();
    if (stored && initial.some((p) => p.pack.id === stored)) return stored;
    return initial[0]?.pack.id ?? null;
  });
  const [view, setView] = useState<AppView>('hub');
  const [studyInitialFilter, setStudyInitialFilter] = useState<'all' | 'wrong'>('all');
  const [studyInitialTopic, setStudyInitialTopic] = useState<string>('all');
  const [formulaOpen, setFormulaOpen] = useState(false);
  const [formulaSectionId, setFormulaSectionId] = useState<string | undefined>(undefined);
  const [importOpen, setImportOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [purgeBanner, setPurgeBanner] = useState<string | null>(() => {
    const { purgedCount } = loadAllActivePacks();
    return purgedCount > 0
      ? `S’han esborrat automàticament ${purgedCount} banc(s) caducat(s) i les seves dades locals.`
      : null;
  });

  const activePack = packs.find((p) => p.pack.id === activePackId) ?? packs[0] ?? null;

  const refreshPacks = useCallback(() => {
    const { packs: nextPacks, purgedCount } = loadAllActivePacks();
    setPacks(nextPacks);
    setProgressMap(loadProgressMap(nextPacks));
    if (purgedCount > 0) {
      setPurgeBanner(
        `S’han esborrat automàticament ${purgedCount} banc(s) caducat(s) i les seves dades locals.`
      );
    }
    setActivePackId((prev) => {
      if (prev && nextPacks.some((p) => p.pack.id === prev)) return prev;
      const next = nextPacks[0]?.pack.id ?? null;
      setStoredActivePackId(next);
      return next;
    });
    if (nextPacks.length === 0) {
      setView('hub');
      setFormulaOpen(false);
    }
  }, []);

  // Periodic expiry kill-switch check every 60 seconds
  useEffect(() => {
    const id = window.setInterval(refreshPacks, 60_000);
    return () => window.clearInterval(id);
  }, [refreshPacks]);

  // Cross-tab color-scheme sync
  useEffect(() => {
    const { COLOR_SCHEME_KEY } = getPackStoragePrefix();
    const onStorage = (e: StorageEvent) => {
      if (e.key === COLOR_SCHEME_KEY) {
        const meta = document.querySelector('meta[name="color-scheme"]');
        if (meta) {
          meta.setAttribute('content', e.newValue === 'dark' ? 'dark' : 'light');
        }
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  // Global keyboard shortcuts (Shift+F formula drawer, ? shortcuts)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      if (e.key === '?' || (e.shiftKey && e.key === '/')) {
        e.preventDefault();
        setShortcutsOpen((prev) => !prev);
      } else if (e.shiftKey && e.key.toLowerCase() === 'f' && activePack?.pack.formulaSheet) {
        e.preventDefault();
        setFormulaSectionId(undefined);
        setFormulaOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activePack]);

  const handleToggleTheme = () => {
    const meta = document.querySelector('meta[name="color-scheme"]');
    const current = getStoredColorScheme() ?? (meta?.getAttribute('content') === 'dark' ? 'dark' : 'light');
    const next = current === 'dark' ? 'light' : 'dark';
    setStoredColorScheme(next);
    if (meta) meta.setAttribute('content', next);
  };

  const handleSelectPack = (packId: string) => {
    setActivePackId(packId);
    setStoredActivePackId(packId);
    setFormulaSectionId(undefined);
  };

  const handleStartStudy = (packId: string, status: 'all' | 'wrong' = 'all', topic = 'all') => {
    handleSelectPack(packId);
    setStudyInitialFilter(status);
    setStudyInitialTopic(topic);
    setView('study');
  };

  const handleStartCompetencies = (packId: string) => {
    handleSelectPack(packId);
    setView('competencies');
  };

  const handleToggleCompetency = (competencyId: string, checked?: boolean) => {
    if (!activePack) return;
    const updated = toggleCompetency(activePack.pack.id, competencyId, checked);
    setProgressMap((prev) => ({ ...prev, [activePack.pack.id]: updated }));
  };

  const handleSetTopicCompetencies = (competencyIds: string[], checked: boolean) => {
    if (!activePack) return;
    const updated = setTopicCompetencies(activePack.pack.id, competencyIds, checked);
    setProgressMap((prev) => ({ ...prev, [activePack.pack.id]: updated }));
  };

  const handleStartExam = (packId: string) => {
    handleSelectPack(packId);
    setView('exam');
  };

  const handleRecordAnswer = (questionId: string, optionId: string, isCorrect: boolean) => {
    if (!activePack) return;
    const updated = recordQuestionAttempt(activePack.pack.id, questionId, optionId, isCorrect);
    setProgressMap((prev) => ({ ...prev, [activePack.pack.id]: updated }));
  };

  const handleCompleteExam = useCallback(
    (
      result: GradedExamResult,
      durationSeconds: number,
      questionResults: Array<{ questionId: string; optionId: string; isCorrect: boolean }>,
      missedIds: string[]
    ) => {
      if (!activePack) return;
      const afterMarks = markMissedQuestionsFromExam(activePack.pack.id, questionResults);
      const afterAttempt = recordExamAttempt(activePack.pack.id, {
        id: `${Date.now()}`,
        date: new Date().toISOString(),
        totalScore: result.totalScore,
        maxScore: result.maxScore,
        sectionScores: result.sections.map((s) => ({
          sectionId: s.sectionId,
          title: s.title,
          score: s.score,
          maxScore: s.maxScore,
          correct: s.correct,
          wrong: s.wrong,
          blank: s.blank,
        })),
        durationSeconds,
        missedQuestionIds: missedIds,
      });
      setProgressMap((prev) => ({
        ...prev,
        [activePack.pack.id]: { ...afterMarks, examHistory: afterAttempt.examHistory },
      }));
    },
    [activePack]
  );

  const handleImportPack = (pack: QuizPack) => {
    addImportedPack(pack);
    refreshPacks();
    handleSelectPack(pack.id);
    setView('hub');
  };

  const handleDeleteImported = (packId: string) => {
    removeImportedPack(packId);
    clearPackData(packId);
    refreshPacks();
  };

  const handleResetProgress = (packId: string) => {
    clearPackData(packId);
    setProgressMap((prev) => ({
      ...prev,
      [packId]: emptyProgress(),
    }));
  };

  const isOverlayOpen = formulaOpen || importOpen || shortcutsOpen;

  return (
    <div className="app-shell">
      <TopBar
        packs={packs}
        activePack={activePack}
        view={view}
        onSelectView={(v) => {
          if (v === 'study') {
            setStudyInitialFilter('all');
            setStudyInitialTopic('all');
          }
          setView(v);
        }}
        onSelectPack={handleSelectPack}
        onOpenFormula={() => {
          setFormulaSectionId(undefined);
          setFormulaOpen(true);
        }}
        onOpenShortcuts={() => setShortcutsOpen(true)}
        onToggleTheme={handleToggleTheme}
      />

      <main className="main-content">
        {purgeBanner && (
          <div className="notice-bar" role="status">
            <span>{purgeBanner}</span>
            <button
              type="button"
              className="btn btn-icon btn-ghost"
              onClick={() => setPurgeBanner(null)}
              aria-label="Tancar avís"
            >
              <IconClose />
            </button>
          </div>
        )}

        {view === 'hub' || !activePack ? (
          <QuizHub
            packs={packs}
            progressMap={progressMap}
            onStartCompetencies={handleStartCompetencies}
            onStartStudy={(id) => handleStartStudy(id, 'all', 'all')}
            onStartExam={handleStartExam}
            onOpenImport={() => setImportOpen(true)}
            onDeleteImported={handleDeleteImported}
            onResetProgress={handleResetProgress}
          />
        ) : view === 'competencies' ? (
          <CompetenciesView
            pack={activePack.pack}
            progress={progressMap[activePack.pack.id] ?? emptyProgress()}
            onToggleCompetency={handleToggleCompetency}
            onSetTopicCompetencies={handleSetTopicCompetencies}
            onPracticeTopic={(topicId) => handleStartStudy(activePack.pack.id, 'all', topicId)}
            onOpenFormula={(secId) => {
              setFormulaSectionId(secId);
              setFormulaOpen(true);
            }}
          />
        ) : view === 'study' ? (
          <StudyView
            pack={activePack.pack}
            progress={progressMap[activePack.pack.id] ?? emptyProgress()}
            initialStatusFilter={studyInitialFilter}
            initialTopicFilter={studyInitialTopic}
            onRecordAnswer={handleRecordAnswer}
            onOpenFormula={(secId) => {
              setFormulaSectionId(secId);
              setFormulaOpen(true);
            }}
            isOverlayOpen={isOverlayOpen}
          />
        ) : (
          <ExamSimulator
            pack={activePack.pack}
            progress={progressMap[activePack.pack.id] ?? emptyProgress()}
            onCompleteExam={handleCompleteExam}
            onReviewMissedInStudy={() => handleStartStudy(activePack.pack.id, 'wrong', 'all')}
            onOpenFormula={(secId) => {
              setFormulaSectionId(secId);
              setFormulaOpen(true);
            }}
            isOverlayOpen={isOverlayOpen}
          />
        )}
      </main>

      <FormulaDrawer
        open={formulaOpen}
        sheet={activePack?.pack.formulaSheet}
        highlightSectionId={formulaSectionId}
        onClose={() => setFormulaOpen(false)}
      />
      <ImportDialog
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onImport={handleImportPack}
      />
      <ShortcutsDialog
        open={shortcutsOpen}
        onClose={() => setShortcutsOpen(false)}
      />
    </div>
  );
}
