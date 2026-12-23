import type { QuizPack } from '../types/quiz';

export function validatePackObject(raw: unknown): { valid: true; pack: QuizPack } | { valid: false; errors: string[] } {
  const errors: string[] = [];
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { valid: false, errors: ['El fitxer JSON ha de contenir un objecte arrel vàlid.'] };
  }
  const obj = raw as Record<string, unknown>;

  if (typeof obj.id !== 'string' || !/^[a-z0-9][a-z0-9-_]*$/i.test(obj.id)) {
    errors.push('Falta un camp "id" alfanumèric vàlid (ex: "fisica-parcial-1").');
  }
  if (typeof obj.title !== 'string' || obj.title.trim().length < 2) {
    errors.push('Falta un camp "title" descriptiu.');
  }
  if (typeof obj.description !== 'string' || obj.description.trim().length < 2) {
    errors.push('Falta un camp "description".');
  }
  if (!Array.isArray(obj.topics) || obj.topics.length === 0) {
    errors.push('El camp "topics" ha de ser una llista amb almenys un tema.');
  }
  if (!Array.isArray(obj.questions) || obj.questions.length === 0) {
    errors.push('El camp "questions" ha de ser una llista amb almenys una pregunta.');
  }

  const topicIds = new Set<string>();
  if (Array.isArray(obj.topics)) {
    for (const [idx, t] of obj.topics.entries()) {
      if (!t || typeof t !== 'object') {
        errors.push(`Tema [${idx}] invàlid.`);
        continue;
      }
      const topic = t as Record<string, unknown>;
      if (typeof topic.id !== 'string' || !topic.id.trim()) {
        errors.push(`Tema [${idx}] sense "id".`);
      } else {
        topicIds.add(topic.id);
      }
      if (typeof topic.title !== 'string' || !topic.title.trim()) {
        errors.push(`Tema [${idx}] sense "title".`);
      }
    }
  }

  const qIds = new Set<string>();
  if (Array.isArray(obj.questions)) {
    for (const [idx, q] of obj.questions.entries()) {
      if (!q || typeof q !== 'object') {
        errors.push(`Pregunta [${idx}] invàlida.`);
        continue;
      }
      const question = q as Record<string, unknown>;
      const qLabel = typeof question.id === 'string' ? question.id : `[${idx}]`;

      if (typeof question.id !== 'string' || !question.id.trim()) {
        errors.push(`Pregunta ${qLabel} sense "id".`);
      } else if (qIds.has(question.id)) {
        errors.push(`Identificador de pregunta duplicat: "${question.id}".`);
      } else {
        qIds.add(question.id);
      }

      if (typeof question.topicId !== 'string' || !topicIds.has(question.topicId)) {
        errors.push(`Pregunta ${qLabel} apunta a un topicId inexistent: "${String(question.topicId)}".`);
      }
      if (question.type !== 'tf' && question.type !== 'mcq') {
        errors.push(`Pregunta ${qLabel}: "type" ha de ser "tf" o "mcq".`);
      }
      if (typeof question.prompt !== 'string' || question.prompt.trim().length < 5) {
        errors.push(`Pregunta ${qLabel}: "prompt" massa curt o absent.`);
      }
      if (!Array.isArray(question.options) || question.options.length < 2) {
        errors.push(`Pregunta ${qLabel}: calen com a mínim 2 opcions.`);
      } else {
        const optIds = new Set<string>();
        for (const opt of question.options) {
          if (!opt || typeof opt !== 'object') continue;
          const o = opt as Record<string, unknown>;
          if (typeof o.id === 'string') optIds.add(o.id);
        }
        if (typeof question.correctOptionId !== 'string' || !optIds.has(question.correctOptionId)) {
          errors.push(`Pregunta ${qLabel}: "correctOptionId" no coincideix amb cap opció.`);
        }
        const optExp = question.optionExplanations as Record<string, unknown> | undefined;
        if (!optExp || typeof optExp !== 'object') {
          errors.push(`Pregunta ${qLabel}: falta "optionExplanations" per explicar cada opció.`);
        } else {
          for (const oid of optIds) {
            if (typeof optExp[oid] !== 'string' || (optExp[oid] as string).trim().length < 3) {
              errors.push(`Pregunta ${qLabel}: falta explicació per a l'opció "${oid}".`);
            }
          }
        }
      }
      if (typeof question.explanation !== 'string' || question.explanation.trim().length < 5) {
        errors.push(`Pregunta ${qLabel}: falta "explanation".`);
      }
    }
  }

  if (obj.competencies !== undefined) {
    if (!Array.isArray(obj.competencies)) {
      errors.push('El camp "competencies" ha de ser una llista.');
    } else {
      const cIds = new Set<string>();
      for (const [idx, c] of obj.competencies.entries()) {
        if (!c || typeof c !== 'object') {
          errors.push(`Competència [${idx}] invàlida.`);
          continue;
        }
        const comp = c as Record<string, unknown>;
        const cLabel = typeof comp.id === 'string' ? comp.id : `[${idx}]`;
        if (typeof comp.id !== 'string' || !comp.id.trim()) {
          errors.push(`Competència ${cLabel} sense "id".`);
        } else if (cIds.has(comp.id)) {
          errors.push(`Identificador de competència duplicat: "${comp.id}".`);
        } else {
          cIds.add(comp.id);
        }
        if (typeof comp.topicId !== 'string' || !topicIds.has(comp.topicId)) {
          errors.push(`Competència ${cLabel} apunta a un topicId inexistent: "${String(comp.topicId)}".`);
        }
        if (typeof comp.title !== 'string' || comp.title.trim().length < 2) {
          errors.push(`Competència ${cLabel}: falta "title".`);
        }
        if (typeof comp.summary !== 'string' || comp.summary.trim().length < 2) {
          errors.push(`Competència ${cLabel}: falta "summary".`);
        }
        if (typeof comp.explanation !== 'string' || comp.explanation.trim().length < 5) {
          errors.push(`Competència ${cLabel}: falta "explanation".`);
        }
      }
    }
  }

  if (obj.expiresAt !== undefined && obj.expiresAt !== null) {
    if (typeof obj.expiresAt !== 'string' || Number.isNaN(Date.parse(obj.expiresAt))) {
      errors.push('El camp "expiresAt" ha de ser una data ISO 8601 vàlida o null.');
    }
  }

  if (!obj.examConfig || typeof obj.examConfig !== 'object') {
    errors.push('Falta el bloc "examConfig".');
  } else {
    const ec = obj.examConfig as Record<string, unknown>;
    if (!Array.isArray(ec.sections) || ec.sections.length === 0) {
      errors.push('"examConfig.sections" ha de contenir almenys una secció.');
    }
  }

  if (errors.length > 0) {
    return { valid: false, errors: errors.slice(0, 12) };
  }
  return { valid: true, pack: raw as QuizPack };
}
