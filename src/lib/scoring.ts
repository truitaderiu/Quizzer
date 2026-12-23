import type { ExamConfig, ExamSectionConfig, QuizQuestion } from '../types/quiz';

export interface SectionScoreBreakdown {
  sectionId: string;
  title: string;
  count: number;
  correct: number;
  wrong: number;
  blank: number;
  penaltyFactor: number;
  rawNet: number;
  penaltyApplied: number;
  score: number;
  maxScore: number;
}

export interface GradedExamResult {
  totalScore: number;
  unclampedScore: number;
  maxScore: number;
  sections: SectionScoreBreakdown[];
  correctTotal: number;
  wrongTotal: number;
  blankTotal: number;
}

export function scoreExamSection(
  section: ExamSectionConfig,
  questions: QuizQuestion[],
  answers: Record<string, string | undefined>,
  maxTotalScore: number
): SectionScoreBreakdown {
  let correct = 0;
  let wrong = 0;
  let blank = 0;

  for (const q of questions) {
    const picked = answers[q.id];
    if (!picked) {
      blank++;
    } else if (picked === q.correctOptionId) {
      correct++;
    } else {
      wrong++;
    }
  }

  const count = questions.length;
  const sectionMax = maxTotalScore * section.weight;
  const pointPerQuestion = count > 0 ? sectionMax / count : 0;
  const penaltyApplied = wrong * section.penaltyFactor * pointPerQuestion;
  const rawNet = correct - wrong * section.penaltyFactor;
  const score = Math.max(0, rawNet * pointPerQuestion);

  return {
    sectionId: section.id,
    title: section.title,
    count,
    correct,
    wrong,
    blank,
    penaltyFactor: section.penaltyFactor,
    rawNet,
    penaltyApplied,
    score,
    maxScore: sectionMax,
  };
}

export function gradeExam(
  config: ExamConfig,
  sectionQuestions: Record<string, QuizQuestion[]>,
  answers: Record<string, string | undefined>
): GradedExamResult {
  const sections = config.sections.map((sec) =>
    scoreExamSection(sec, sectionQuestions[sec.id] ?? [], answers, config.maxScore)
  );
  const unclampedScore = sections.reduce((sum, s) => sum + s.score, 0);
  const totalScore = Math.max(0, Math.min(config.maxScore, unclampedScore));
  return {
    totalScore,
    unclampedScore,
    maxScore: config.maxScore,
    sections,
    correctTotal: sections.reduce((s, x) => s + x.correct, 0),
    wrongTotal: sections.reduce((s, x) => s + x.wrong, 0),
    blankTotal: sections.reduce((s, x) => s + x.blank, 0),
  };
}
