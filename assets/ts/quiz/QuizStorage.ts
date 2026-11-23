// =============================================================================
// QuizStorage.ts — Persistance localStorage & synchronisation des badges DOM
// =============================================================================

import { computeScorePercentage, resolvePassingScore } from './QuizEvaluator';
import type { QuizProgressMap, SavedQuizResult } from './QuizTypes';

export const QUIZ_STORAGE_KEY = 'finclair_quiz_progress_v1';

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isValidSavedResult = (value: unknown): value is SavedQuizResult => {
  if (!isRecord(value)) {
    return false;
  }

  return (
    typeof value.bestScore === 'number' &&
    Number.isFinite(value.bestScore) &&
    typeof value.total === 'number' &&
    Number.isFinite(value.total) &&
    value.total > 0 &&
    typeof value.percentage === 'number' &&
    Number.isFinite(value.percentage) &&
    typeof value.passed === 'boolean' &&
    typeof value.updatedAt === 'string'
  );
};

/**
 * Lit l'ensemble des scores sauvegardés en localStorage (tolérant au mode navigation privée).
 */
export const readAllQuizProgress = (): QuizProgressMap => {
  try {
    const raw = window.localStorage.getItem(QUIZ_STORAGE_KEY);
    if (!raw) {
      return {};
    }

    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) {
      return {};
    }

    const map: QuizProgressMap = {};
    for (const [key, entry] of Object.entries(parsed)) {
      if (key.length > 0 && isValidSavedResult(entry)) {
        map[key] = entry;
      }
    }
    return map;
  } catch {
    return {};
  }
};

/**
 * Récupère le résultat sauvegardé pour un identifiant d'article (`pillar/slug`).
 */
export const getQuizResult = (quizId: string): SavedQuizResult | null => {
  if (!quizId) {
    return null;
  }
  const all = readAllQuizProgress();
  return all[quizId] ?? null;
};

/**
 * Met à jour tous les badges `[data-quiz-trigger="<quizId>"] [data-quiz-saved-badge]` présents dans le document.
 */
export const syncTriggerBadges = (
  quizId: string,
  result: SavedQuizResult | null = getQuizResult(quizId),
): void => {
  if (!quizId) {
    return;
  }

  const triggers = document.querySelectorAll<HTMLElement>('[data-quiz-trigger]');
  for (const trigger of triggers) {
    if (trigger.dataset.quizTrigger !== quizId) {
      continue;
    }

    const badge = trigger.querySelector<HTMLElement>('[data-quiz-saved-badge]');
    const openLabel = trigger.querySelector<HTMLElement>('[data-quiz-open-label]');

    if (!badge) {
      continue;
    }

    if (!result) {
      badge.hidden = true;
      badge.textContent = '';
      badge.classList.remove('is-passed', 'is-attempted');
      continue;
    }

    badge.hidden = false;
    badge.classList.toggle('is-passed', result.passed);
    badge.classList.toggle('is-attempted', !result.passed);

    if (result.passed) {
      badge.textContent = `✓ Acquis validés (${result.bestScore}/${result.total})`;
    } else {
      badge.textContent = `Meilleur score : ${result.bestScore}/${result.total} (${result.percentage} %)`;
    }

    if (openLabel) {
      openLabel.textContent = result.passed ? 'Refaire le quiz' : 'Améliorer mon score';
    }
  }
};

/**
 * Enregistre le score obtenu en ne conservant que le meilleur résultat (en pourcentage puis en score brut).
 * Met automatiquement à jour les badges DOM correspondants sur la page.
 */
export const saveQuizAttempt = (
  quizId: string,
  score: number,
  total: number,
  passingScore?: number,
): SavedQuizResult => {
  const threshold = resolvePassingScore(passingScore);
  const boundedTotal = Math.max(1, Math.trunc(total));
  const boundedScore = Math.min(Math.max(0, Math.trunc(score)), boundedTotal);
  const percentage = computeScorePercentage(boundedScore, boundedTotal);
  const passed = percentage >= threshold;
  const nowIso = new Date().toISOString();

  const currentEntry: SavedQuizResult = {
    bestScore: boundedScore,
    total: boundedTotal,
    percentage,
    passed,
    updatedAt: nowIso,
  };

  if (!quizId) {
    return currentEntry;
  }

  const all = readAllQuizProgress();
  const existing = all[quizId];

  const isBetterOrEqual =
    !existing ||
    existing.total !== boundedTotal ||
    percentage > existing.percentage ||
    (percentage === existing.percentage && boundedScore >= existing.bestScore);

  const bestEntry: SavedQuizResult = isBetterOrEqual
    ? {
        bestScore: boundedScore,
        total: boundedTotal,
        percentage,
        passed: passed || (existing?.total === boundedTotal && existing.passed),
        updatedAt: nowIso,
      }
    : existing;

  all[quizId] = bestEntry;

  try {
    window.localStorage.setItem(QUIZ_STORAGE_KEY, JSON.stringify(all));
  } catch {
    // Navigation privée ou quota dépassé : on conserve tout de même la mise à jour visuelle en mémoire
  }

  syncTriggerBadges(quizId, bestEntry);
  return bestEntry;
};

/**
 * Hydrate au chargement de la page tous les encarts de déclenchement présents dans le DOM.
 */
export const hydrateAllQuizTriggers = (): void => {
  const all = readAllQuizProgress();
  const triggers = document.querySelectorAll<HTMLElement>('[data-quiz-trigger]');

  for (const trigger of triggers) {
    const quizId = trigger.dataset.quizTrigger ?? '';
    if (quizId) {
      syncTriggerBadges(quizId, all[quizId] ?? null);
    }
  }
};

export const QuizStorage = {
  readAll: readAllQuizProgress,
  getResult: getQuizResult,
  saveAttempt: saveQuizAttempt,
  syncTriggerBadges,
  hydrateAllTriggers: hydrateAllQuizTriggers,
} as const;
