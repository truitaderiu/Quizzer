import type { PackProgress, QuizPack, QuizQuestion } from '../types/quiz';

function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export interface GeneratedExam {
  sectionQuestions: Record<string, QuizQuestion[]>;
  orderedQuestions: Array<{ question: QuizQuestion; sectionId: string; sectionTitle: string }>;
}

export function generateExam(pack: QuizPack, progress: PackProgress): GeneratedExam {
  const sectionQuestions: Record<string, QuizQuestion[]> = {};
  const orderedQuestions: Array<{ question: QuizQuestion; sectionId: string; sectionTitle: string }> = [];
  const usedIds = new Set<string>();

  const prioritize = (pool: QuizQuestion[]): QuizQuestion[] => {
    const unseen = shuffle(pool.filter((q) => !progress.questions[q.id]));
    const wrong = shuffle(pool.filter((q) => progress.questions[q.id]?.status === 'wrong'));
    const correct = shuffle(pool.filter((q) => progress.questions[q.id]?.status === 'correct'));
    return [...unseen, ...wrong, ...correct];
  };

  for (const section of pack.examConfig.sections) {
    const typePool = pack.questions.filter(
      (q) => q.type === section.questionType && !usedIds.has(q.id)
    );
    const chosen: QuizQuestion[] = [];
    const perTopic =
      section.perTopic && section.perTopic > 0
        ? section.perTopic
        : pack.topics.length > 0 && section.count % pack.topics.length === 0
          ? section.count / pack.topics.length
          : 0;

    if (perTopic > 0) {
      for (const topic of shuffle(pack.topics)) {
        const topicPool = prioritize(typePool.filter((q) => q.topicId === topic.id && !usedIds.has(q.id)));
        const take = topicPool.slice(0, perTopic);
        for (const q of take) {
          chosen.push(q);
          usedIds.add(q.id);
        }
      }
    }

    if (chosen.length < section.count) {
      const remaining = prioritize(typePool.filter((q) => !usedIds.has(q.id)));
      for (const q of remaining) {
        if (chosen.length >= section.count) break;
        chosen.push(q);
        usedIds.add(q.id);
      }
    }

    const finalSection = shuffle(chosen).slice(0, section.count);
    sectionQuestions[section.id] = finalSection;
    for (const q of finalSection) {
      orderedQuestions.push({
        question: q,
        sectionId: section.id,
        sectionTitle: section.title,
      });
    }
  }

  return { sectionQuestions, orderedQuestions };
}
