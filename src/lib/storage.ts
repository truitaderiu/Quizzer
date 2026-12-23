import type { PackProgress, QuestionProgress, ExamAttemptSummary } from '../types/quiz';

const PROGRESS_PREFIX = 'quizzer:progress:';
const IMPORTED_PACKS_KEY = 'quizzer:imported-packs';
const COLOR_SCHEME_KEY = 'quizzer:color-scheme';
const ACTIVE_PACK_KEY = 'quizzer:active-pack';
const EXAM_SESSION_PREFIX = 'quizzer:exam-session:';

export function emptyProgress(): PackProgress {
  return { questions: {}, checkedCompetencies: {}, examHistory: [] };
}

export function loadPackProgress(packId: string): PackProgress {
  try {
    const raw = localStorage.getItem(`${PROGRESS_PREFIX}${packId}`);
    if (!raw) return emptyProgress();
    const parsed = JSON.parse(raw) as Partial<PackProgress>;
    return {
      questions: parsed.questions && typeof parsed.questions === 'object' ? parsed.questions : {},
      checkedCompetencies:
        parsed.checkedCompetencies && typeof parsed.checkedCompetencies === 'object'
          ? parsed.checkedCompetencies
          : {},
      examHistory: Array.isArray(parsed.examHistory) ? parsed.examHistory : [],
    };
  } catch {
    return emptyProgress();
  }
}

export function savePackProgress(packId: string, progress: PackProgress): void {
  try {
    localStorage.setItem(`${PROGRESS_PREFIX}${packId}`, JSON.stringify(progress));
  } catch {
    // Ignore quota/storage denial errors gracefully
  }
}

export function recordQuestionAttempt(
  packId: string,
  questionId: string,
  optionId: string,
  isCorrect: boolean
): PackProgress {
  const current = loadPackProgress(packId);
  const prev = current.questions[questionId];
  const nextEntry: QuestionProgress = {
    status: isCorrect ? 'correct' : 'wrong',
    attempts: (prev?.attempts ?? 0) + 1,
    correctCount: (prev?.correctCount ?? 0) + (isCorrect ? 1 : 0),
    wrongCount: (prev?.wrongCount ?? 0) + (isCorrect ? 0 : 1),
    lastOptionId: optionId,
    updatedAt: new Date().toISOString(),
  };
  const updated: PackProgress = {
    ...current,
    questions: {
      ...current.questions,
      [questionId]: nextEntry,
    },
  };
  savePackProgress(packId, updated);
  return updated;
}

export function recordExamAttempt(packId: string, summary: ExamAttemptSummary): PackProgress {
  const current = loadPackProgress(packId);
  const updated: PackProgress = {
    ...current,
    examHistory: [summary, ...current.examHistory].slice(0, 20),
  };
  savePackProgress(packId, updated);
  return updated;
}

export function toggleCompetency(
  packId: string,
  competencyId: string,
  checked?: boolean
): PackProgress {
  const current = loadPackProgress(packId);
  const nextVal = checked !== undefined ? checked : !current.checkedCompetencies[competencyId];
  const nextChecked = { ...current.checkedCompetencies };
  if (nextVal) {
    nextChecked[competencyId] = true;
  } else {
    delete nextChecked[competencyId];
  }
  const updated: PackProgress = {
    ...current,
    checkedCompetencies: nextChecked,
  };
  savePackProgress(packId, updated);
  return updated;
}

export function setTopicCompetencies(
  packId: string,
  competencyIds: string[],
  checked: boolean
): PackProgress {
  const current = loadPackProgress(packId);
  const nextChecked = { ...current.checkedCompetencies };
  for (const id of competencyIds) {
    if (checked) {
      nextChecked[id] = true;
    } else {
      delete nextChecked[id];
    }
  }
  const updated: PackProgress = {
    ...current,
    checkedCompetencies: nextChecked,
  };
  savePackProgress(packId, updated);
  return updated;
}

export function markMissedQuestionsFromExam(
  packId: string,
  results: Array<{ questionId: string; optionId: string; isCorrect: boolean }>
): PackProgress {
  const current = loadPackProgress(packId);
  const nextQuestions = { ...current.questions };
  const now = new Date().toISOString();
  for (const r of results) {
    const prev = nextQuestions[r.questionId];
    nextQuestions[r.questionId] = {
      status: r.isCorrect ? 'correct' : 'wrong',
      attempts: (prev?.attempts ?? 0) + 1,
      correctCount: (prev?.correctCount ?? 0) + (r.isCorrect ? 1 : 0),
      wrongCount: (prev?.wrongCount ?? 0) + (r.isCorrect ? 0 : 1),
      lastOptionId: r.optionId,
      updatedAt: now,
    };
  }
  const updated: PackProgress = { ...current, questions: nextQuestions };
  savePackProgress(packId, updated);
  return updated;
}

export function clearPackData(packId: string): void {
  try {
    localStorage.removeItem(`${PROGRESS_PREFIX}${packId}`);
    localStorage.removeItem(`${EXAM_SESSION_PREFIX}${packId}`);
    if (localStorage.getItem(ACTIVE_PACK_KEY) === packId) {
      localStorage.removeItem(ACTIVE_PACK_KEY);
    }
  } catch {
    // ignore
  }
}

export function purgeExpiredStorageKeys(activePackIds: Set<string>, expiredPackIds: Set<string>): void {
  try {
    for (const id of expiredPackIds) {
      clearPackData(id);
    }
    const keysToCheck: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k) keysToCheck.push(k);
    }
    for (const key of keysToCheck) {
      if (key.startsWith(PROGRESS_PREFIX)) {
        const id = key.slice(PROGRESS_PREFIX.length);
        if (expiredPackIds.has(id) || (expiredPackIds.size > 0 && !activePackIds.has(id))) {
          localStorage.removeItem(key);
        }
      }
      if (key.startsWith(EXAM_SESSION_PREFIX)) {
        const id = key.slice(EXAM_SESSION_PREFIX.length);
        if (expiredPackIds.has(id)) {
          localStorage.removeItem(key);
        }
      }
    }
  } catch {
    // ignore
  }
}

export function getImportedPacksRaw(): unknown[] {
  try {
    const raw = localStorage.getItem(IMPORTED_PACKS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveImportedPacksRaw(packs: unknown[]): void {
  try {
    localStorage.setItem(IMPORTED_PACKS_KEY, JSON.stringify(packs));
  } catch {
    // ignore
  }
}

export function getStoredColorScheme(): 'light' | 'dark' | null {
  try {
    const v = localStorage.getItem(COLOR_SCHEME_KEY);
    return v === 'dark' || v === 'light' ? v : null;
  } catch {
    return null;
  }
}

export function setStoredColorScheme(scheme: 'light' | 'dark'): void {
  try {
    localStorage.setItem(COLOR_SCHEME_KEY, scheme);
  } catch {
    // ignore
  }
}

export function getStoredActivePackId(): string | null {
  try {
    return localStorage.getItem(ACTIVE_PACK_KEY);
  } catch {
    return null;
  }
}

export function setStoredActivePackId(packId: string | null): void {
  try {
    if (packId) {
      localStorage.setItem(ACTIVE_PACK_KEY, packId);
    } else {
      localStorage.removeItem(ACTIVE_PACK_KEY);
    }
  } catch {
    // ignore
  }
}

export function getPackStoragePrefix() {
  return { COLOR_SCHEME_KEY, PROGRESS_PREFIX, IMPORTED_PACKS_KEY, ACTIVE_PACK_KEY };
}
