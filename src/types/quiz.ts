export type QuestionType = 'tf' | 'mcq';

export interface QuizTopic {
  id: string;
  code: string;
  title: string;
  shortTitle: string;
  description?: string;
}

export interface QuizOption {
  id: string;
  label: string;
  text: string;
}

export interface QuizTable {
  caption?: string;
  headers: string[];
  rows: string[][];
}

export type DiagramSpec =
  | {
      kind: 'voltmeter-incognita';
      labels?: { emf?: string; rv?: string; ri?: string };
    }
  | {
      kind: 'resistor-incognita';
      labels?: { emf?: string; rx?: string; ri?: string };
    }
  | {
      kind: 'kirchhoff-3branch';
      labels?: {
        e1?: string;
        e2?: string;
        e3?: string;
        r1?: string;
        r2?: string;
        r3?: string;
        r4?: string;
        r5?: string;
        a1Pol?: 'normal' | 'inverted';
        a2Pol?: 'normal' | 'inverted';
        a3Pol?: 'normal' | 'inverted';
      };
    }
  | {
      kind: 'crk-box';
      title?: string;
      jumpers?: Array<[string, string]>;
      labels?: { v0?: string; c1?: string; c2?: string; r?: string; rv?: string };
    }
  | {
      kind: 'rc-discharge-circuit';
      labels?: { v0?: string; c?: string; r?: string; rv?: string };
    }
  | {
      kind: 'linear-plot';
      title?: string;
      xLabel: string;
      yLabel: string;
      xTicks: number[];
      yTicks: number[];
      lines: Array<{
        label?: string;
        slope: number;
        intercept: number;
        dashed?: boolean;
      }>;
      points?: Array<{ x: number; y: number }>;
    }
  | {
      kind: 'coil-axis';
      labels?: { r?: string; x?: string; n?: string; i?: string };
    }
  | {
      kind: 'magnetic-triangle';
      labels?: { bt?: string; bx?: string; b?: string; theta?: string };
    };

export interface QuizQuestion {
  id: string;
  topicId: string;
  type: QuestionType;
  prompt: string;
  table?: QuizTable;
  diagram?: DiagramSpec;
  options: QuizOption[];
  correctOptionId: string;
  explanation: string;
  optionExplanations: Record<string, string>;
  formulaRef?: string;
  source?: string;
  tags?: string[];
}

export interface FormulaItem {
  label?: string;
  latex: string;
  note?: string;
}

export interface FormulaSection {
  id: string;
  title: string;
  diagrams?: DiagramSpec[];
  formulas: FormulaItem[];
}

export interface FormulaSheet {
  title: string;
  subtitle?: string;
  sections: FormulaSection[];
}

export interface ExamSectionConfig {
  id: string;
  title: string;
  questionType: QuestionType;
  count: number;
  weight: number;
  penaltyFactor: number;
  perTopic?: number;
  description?: string;
}

export interface ExamConfig {
  title: string;
  durationMinutes: number;
  maxScore: number;
  sections: ExamSectionConfig[];
  notes?: string[];
}

export interface QuizCompetency {
  id: string;
  topicId: string;
  code: string;
  title: string;
  summary: string;
  explanation: string;
  keyFormula?: string;
  examTip?: string;
  table?: QuizTable;
  diagram?: DiagramSpec;
  formulaRef?: string;
}

export interface QuizPack {
  schemaVersion: number;
  id: string;
  title: string;
  subtitle?: string;
  description: string;
  language: string;
  expiresAt?: string | null;
  topics: QuizTopic[];
  examConfig: ExamConfig;
  formulaSheet?: FormulaSheet;
  competencies?: QuizCompetency[];
  questions: QuizQuestion[];
}

export type PackSource = 'bundled' | 'imported';

export interface LoadedPack {
  pack: QuizPack;
  source: PackSource;
}

export interface QuestionProgress {
  status: 'correct' | 'wrong';
  attempts: number;
  correctCount: number;
  wrongCount: number;
  lastOptionId: string;
  updatedAt: string;
}

export interface ExamAttemptSummary {
  id: string;
  date: string;
  totalScore: number;
  maxScore: number;
  sectionScores: Array<{
    sectionId: string;
    title: string;
    score: number;
    maxScore: number;
    correct: number;
    wrong: number;
    blank: number;
  }>;
  durationSeconds: number;
  missedQuestionIds: string[];
}

export interface PackProgress {
  questions: Record<string, QuestionProgress>;
  checkedCompetencies: Record<string, boolean>;
  examHistory: ExamAttemptSummary[];
}

export type AppView = 'hub' | 'competencies' | 'study' | 'exam';
