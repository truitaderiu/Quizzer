import type { QuizPack } from '../types/quiz';

export const TEMPLATE_QUIZ_PACK: QuizPack = {
  schemaVersion: 1,
  id: 'exemple-nou-quiz',
  title: 'Nom de l’assignatura o examen',
  subtitle: 'Quadrimestre / Convocatòria',
  description: 'Descripció breu del temari, criteris i tipus de preguntes incloses en aquest pack.',
  language: 'ca',
  expiresAt: null,
  topics: [
    {
      id: 't1',
      code: 'T1',
      title: 'Tema 1 · Fonaments',
      shortTitle: 'T1 · Fonaments',
    },
  ],
  examConfig: {
    title: 'Simulacre d’examen',
    durationMinutes: 45,
    maxScore: 10,
    sections: [
      {
        id: 'part1',
        title: 'Part 1 · Qüestions V/F',
        questionType: 'tf',
        count: 1,
        weight: 0.5,
        penaltyFactor: 1,
        description: 'Cada error resta 1 pregunta encertada. En blanc no resta.',
      },
      {
        id: 'part2',
        title: 'Part 2 · Problemes tipus test',
        questionType: 'mcq',
        count: 1,
        weight: 0.5,
        penaltyFactor: 0.25,
        description: '5 opcions. Cada error resta 1/4 del valor d’una correcta.',
      },
    ],
  },
  formulaSheet: {
    title: 'Formulari de referència',
    sections: [
      {
        id: 'base',
        title: 'Relacions bàsiques',
        formulas: [
          {
            label: 'Exemple',
            latex: 'E = \\frac{1}{2} m v^2',
          },
        ],
      },
    ],
  },
  competencies: [
    {
      id: 't1-c1',
      topicId: 't1',
      code: 'T1.1',
      title: 'Energia cinètica i dependència amb la velocitat',
      summary: 'Comprendre com escala l’energia cinètica amb la massa i la velocitat.',
      explanation: 'L’energia cinètica és proporcional a la massa $m$ i al quadrat de la velocitat $v$. Per això, duplicar $v$ multiplica $E_c$ per $4$.',
      keyFormula: 'E_c = \\frac{1}{2} m v^2',
      examTip: 'Vigila de no confondre energia cinètica ($\\frac{1}{2}mv^2$) amb quantitat de moviment ($mv$).',
      formulaRef: 'base',
    },
  ],
  questions: [
    {
      id: 't1-tf-01',
      topicId: 't1',
      type: 'tf',
      prompt: 'L’energia cinètica d’un cos de massa $m$ es duplica si es duplica la seva velocitat $v$.',
      options: [
        { id: 'v', label: 'V', text: 'Vertader' },
        { id: 'f', label: 'F', text: 'Fals' },
      ],
      correctOptionId: 'f',
      explanation: 'Com que $E_c = \\frac{1}{2} m v^2$, si $v\' = 2v$, aleshores $E_c\' = \\frac{1}{2} m (2v)^2 = 4 E_c$. L’energia es quadruplica, no es duplica.',
      optionExplanations: {
        v: 'Incorrecte: aquesta opció oblida que la velocitat apareix elevada al quadrat a la fórmula de l’energia cinètica.',
        f: 'Correcte: la dependència és quadràtica amb $v$, de manera que duplicar la velocitat multiplica l’energia per $2^2 = 4$.',
      },
      formulaRef: 'base',
    },
    {
      id: 't1-mcq-01',
      topicId: 't1',
      type: 'mcq',
      prompt: 'Quina energia cinètica té un cos de massa $m = 2{,}0\\,\\text{kg}$ que es mou a $v = 3{,}0\\,\\text{m/s}$?',
      options: [
        { id: 'a', label: 'A', text: '$3{,}0\\,\\text{J}$' },
        { id: 'b', label: 'B', text: '$6{,}0\\,\\text{J}$' },
        { id: 'c', label: 'C', text: '$9{,}0\\,\\text{J}$' },
        { id: 'd', label: 'D', text: '$18{,}0\\,\\text{J}$' },
        { id: 'e', label: 'E', text: '$4{,}5\\,\\text{J}$' },
      ],
      correctOptionId: 'c',
      explanation: 'Substituint a $E_c = \\frac{1}{2} m v^2 = \\frac{1}{2}(2{,}0)(3{,}0)^2 = 9{,}0\\,\\text{J}$.',
      optionExplanations: {
        a: 'Incorrecte: resulta de no elevar la velocitat al quadrat ($\\frac{1}{2} \\cdot 2 \\cdot 3$).',
        b: 'Incorrecte: correspon al moment lineal $p = mv$, no a l’energia cinètica.',
        c: 'Correcte: $\\frac{1}{2} \\cdot 2{,}0 \\cdot 9{,}0 = 9{,}0\\,\\text{J}$.',
        d: 'Incorrecte: omet el factor $\\frac{1}{2}$ de la fórmula ($m v^2$).',
        e: 'Incorrecte: divideix un cop més per 2 de manera indeguda.',
      },
      formulaRef: 'base',
    },
  ],
};

export function downloadTemplateJson(): void {
  const blob = new Blob([JSON.stringify(TEMPLATE_QUIZ_PACK, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'quizzer-plantilla.json';
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
