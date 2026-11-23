// =============================================================================
// QuizEvaluator.ts — Logique pure d'évaluation d'un quiz (zéro dépendance DOM)
// =============================================================================

import type { QuestionEvaluation, QuizQuestion } from './QuizTypes';

const DEFAULT_PASSING_SCORE = 75;

/**
 * Normalise une liste d'index : filtre les entiers finis >= 0, déduplique et trie par ordre croissant.
 */
export const normalizeIndices = (indices: readonly number[], maxOptionCount?: number): number[] => {
  const unique = new Set<number>();

  for (const raw of indices) {
    if (!Number.isInteger(raw) || raw < 0) {
      continue;
    }
    if (maxOptionCount !== undefined && raw >= maxOptionCount) {
      continue;
    }
    unique.add(raw);
  }

  return [...unique].sort((a, b) => a - b);
};

/**
 * Évalue la réponse d'un visiteur à une question à choix unique ou multiples.
 */
export const evaluateQuestion = (
  question: QuizQuestion,
  selectedIndices: readonly number[],
): QuestionEvaluation => {
  const optionCount = question.options.length;
  const normalizedSelected = normalizeIndices(selectedIndices, optionCount);
  const normalizedCorrect = normalizeIndices(question.correct, optionCount);

  const selectedSet = new Set<number>(normalizedSelected);
  const correctSet = new Set<number>(normalizedCorrect);

  const missedCorrectIndices = normalizedCorrect.filter((index) => !selectedSet.has(index));
  const wrongSelectedIndices = normalizedSelected.filter((index) => !correctSet.has(index));

  const isCorrect =
    normalizedSelected.length > 0 &&
    normalizedSelected.length === normalizedCorrect.length &&
    missedCorrectIndices.length === 0 &&
    wrongSelectedIndices.length === 0;

  return {
    isCorrect,
    selectedIndices: normalizedSelected,
    correctIndices: normalizedCorrect,
    missedCorrectIndices,
    wrongSelectedIndices,
  };
};

/**
 * Calcule le pourcentage de réussite arrondi à l'entier le plus proche (0 à 100).
 */
export const computeScorePercentage = (correctCount: number, total: number): number => {
  if (!Number.isFinite(total) || total <= 0 || !Number.isFinite(correctCount) || correctCount <= 0) {
    return 0;
  }

  const bounded = Math.min(Math.max(0, correctCount), total);
  return Math.round((bounded / total) * 100);
};

/**
 * Normalise le seuil de réussite d'un quiz (75 % par défaut).
 */
export const resolvePassingScore = (passingScore?: number): number => {
  if (typeof passingScore !== 'number' || !Number.isFinite(passingScore)) {
    return DEFAULT_PASSING_SCORE;
  }

  return Math.min(100, Math.max(1, Math.round(passingScore)));
};
