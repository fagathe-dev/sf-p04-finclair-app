// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { computeScorePercentage, evaluateQuestion, resolvePassingScore } from './QuizEvaluator';
import { QuizModalController } from './QuizModalController';
import { QUIZ_STORAGE_KEY, QuizStorage } from './QuizStorage';
import type { QuizDefinition, QuizQuestion } from './QuizTypes';

describe('QuizEvaluator', () => {
  const singleQuestion: QuizQuestion = {
    type: 'single',
    question: 'Pourquoi un PEL à 2,00 % brut rapporte-t-il moins qu’un Livret A à 1,70 % ?',
    options: [
      'Parce que les intérêts ne sont versés que tous les 4 ans',
      'Parce que les intérêts sont soumis au PFU de 30 %, soit 1,40 % net',
      'Parce que le plafond est inférieur',
    ],
    correct: [1],
    explanation: '2,00 % × 0,70 = 1,40 % net.',
  };

  const multipleQuestion: QuizQuestion = {
    type: 'multiple',
    question: 'Quels placements sont exonérés d’impôt ?',
    options: ['Livret A', 'PEL récent', 'LEP', 'LDDS'],
    correct: [0, 2, 3],
    explanation: 'Livret A, LEP et LDDS sont 100 % exonérés.',
  };

  it('valide une réponse unique exacte et rejette une mauvaise option', () => {
    const ok = evaluateQuestion(singleQuestion, [1]);
    expect(ok.isCorrect).toBe(true);
    expect(ok.missedCorrectIndices).toEqual([]);
    expect(ok.wrongSelectedIndices).toEqual([]);

    const ko = evaluateQuestion(singleQuestion, [0]);
    expect(ko.isCorrect).toBe(false);
    expect(ko.missedCorrectIndices).toEqual([1]);
    expect(ko.wrongSelectedIndices).toEqual([0]);
  });

  it('déduplique et trie les index pour une question à choix multiples', () => {
    const exactOutOfOrder = evaluateQuestion(multipleQuestion, [3, 0, 2, 0]);
    expect(exactOutOfOrder.isCorrect).toBe(true);
    expect(exactOutOfOrder.selectedIndices).toEqual([0, 2, 3]);

    const partial = evaluateQuestion(multipleQuestion, [0, 2]);
    expect(partial.isCorrect).toBe(false);
    expect(partial.missedCorrectIndices).toEqual([3]);

    const extraWrong = evaluateQuestion(multipleQuestion, [0, 1, 2, 3]);
    expect(extraWrong.isCorrect).toBe(false);
    expect(extraWrong.wrongSelectedIndices).toEqual([1]);
  });

  it('calcule le pourcentage de score et normalise le seuil de réussite', () => {
    expect(computeScorePercentage(3, 4)).toBe(75);
    expect(computeScorePercentage(2, 3)).toBe(67);
    expect(computeScorePercentage(0, 3)).toBe(0);
    expect(computeScorePercentage(5, 0)).toBe(0);
    expect(resolvePassingScore(undefined)).toBe(75);
    expect(resolvePassingScore(80)).toBe(80);
  });
});

describe('QuizStorage & QuizModalController', () => {
  const sampleQuiz: QuizDefinition = {
    title: 'Testez vos réflexes : Taux brut vs Taux net',
    passing_score: 75,
    questions: [
      {
        type: 'single',
        question: 'Question 1 ?',
        options: ['Option A', 'Option B'],
        correct: [1],
        explanation: 'Explication 1',
      },
      {
        type: 'multiple',
        question: 'Question 2 ?',
        options: ['Choix 1', 'Choix 2', 'Choix 3'],
        correct: [0, 2],
        explanation: 'Explication 2',
      },
    ],
  };

  beforeEach(() => {
    window.localStorage.clear();
    document.body.innerHTML = '';

    // Polyfill showModal / close pour jsdom
    HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement): void {
      this.setAttribute('open', '');
    };
    HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement): void {
      this.removeAttribute('open');
      this.dispatchEvent(new Event('close'));
    };
  });

  it('conserve uniquement le meilleur score en localStorage et synchronise le badge', () => {
    document.body.innerHTML = `
      <aside data-quiz-trigger="epargne-fiscalite/livret-a-ou-pel-taux-brut-net">
        <span data-quiz-saved-badge hidden></span>
        <span data-quiz-open-label>Démarrer le quiz</span>
      </aside>
    `;

    const first = QuizStorage.saveAttempt('epargne-fiscalite/livret-a-ou-pel-taux-brut-net', 1, 2, 75);
    expect(first.percentage).toBe(50);
    expect(first.passed).toBe(false);

    const badge = document.querySelector<HTMLElement>('[data-quiz-saved-badge]')!;
    expect(badge.hidden).toBe(false);
    expect(badge.textContent).toContain('1/2');

    const better = QuizStorage.saveAttempt('epargne-fiscalite/livret-a-ou-pel-taux-brut-net', 2, 2, 75);
    expect(better.percentage).toBe(100);
    expect(better.passed).toBe(true);
    expect(badge.textContent).toContain('Acquis validés (2/2)');

    // Une tentative ultérieure moins bonne ne doit pas écraser le meilleur score
    const lower = QuizStorage.saveAttempt('epargne-fiscalite/livret-a-ou-pel-taux-brut-net', 0, 2, 75);
    expect(lower.bestScore).toBe(2);
    expect(lower.passed).toBe(true);
    expect(window.localStorage.getItem(QUIZ_STORAGE_KEY)).toContain('"bestScore":2');
  });

  it('pilote le parcours complet dans la modale jusqu’au bilan', () => {
    const payload = JSON.stringify(sampleQuiz).replace(/"/g, '&quot;');
    document.body.innerHTML = `
      <aside data-quiz-trigger="epargne-fiscalite/test">
        <span data-quiz-saved-badge hidden></span>
        <button type="button" data-quiz-open="quiz-modal-test"><span data-quiz-open-label>Démarrer le quiz</span></button>
      </aside>
      <dialog id="quiz-modal-test" data-quiz-modal data-quiz-id="epargne-fiscalite/test" data-quiz-payload="${payload}">
        <span data-quiz-step-label></span>
        <div role="progressbar" data-quiz-progress><div data-quiz-progress-fill></div></div>
        <div data-quiz-stage></div>
        <div data-quiz-feedback aria-live="polite" hidden></div>
        <button type="button" data-quiz-submit disabled>Valider ma réponse</button>
        <button type="button" data-quiz-next hidden>Question suivante</button>
        <button type="button" data-quiz-restart hidden>Refaire le quiz</button>
        <button type="button" data-quiz-close>Fermer</button>
      </dialog>
    `;

    QuizModalController.initAll();

    const openBtn = document.querySelector<HTMLButtonElement>('[data-quiz-open="quiz-modal-test"]')!;
    const dialog = document.querySelector<HTMLDialogElement>('#quiz-modal-test')!;
    const submitBtn = dialog.querySelector<HTMLButtonElement>('[data-quiz-submit]')!;
    const nextBtn = dialog.querySelector<HTMLButtonElement>('[data-quiz-next]')!;
    const feedback = dialog.querySelector<HTMLElement>('[data-quiz-feedback]')!;

    openBtn.click();
    expect(dialog.hasAttribute('open')).toBe(true);

    // Question 1 : sélectionner la bonne réponse (index 1)
    const q1Inputs = dialog.querySelectorAll<HTMLInputElement>('.fc-quiz-dialog__input');
    expect(q1Inputs).toHaveLength(2);
    q1Inputs[1]!.checked = true;
    q1Inputs[1]!.dispatchEvent(new Event('change'));
    expect(submitBtn.disabled).toBe(false);

    submitBtn.click();
    expect(feedback.hidden).toBe(false);
    expect(feedback.textContent).toContain('Explication 1');
    expect(nextBtn.hidden).toBe(false);

    // Passage à la question 2
    nextBtn.click();
    const q2Inputs = dialog.querySelectorAll<HTMLInputElement>('.fc-quiz-dialog__input');
    expect(q2Inputs).toHaveLength(3);
    q2Inputs[0]!.checked = true;
    q2Inputs[0]!.dispatchEvent(new Event('change'));
    q2Inputs[2]!.checked = true;
    q2Inputs[2]!.dispatchEvent(new Event('change'));

    submitBtn.click();
    nextBtn.click();

    // Écran de bilan
    expect(dialog.textContent).toContain('2 / 2 (100 %)');
    const badge = document.querySelector<HTMLElement>('[data-quiz-saved-badge]')!;
    expect(badge.hidden).toBe(false);
    expect(badge.textContent).toContain('Acquis validés (2/2)');
  });
});
