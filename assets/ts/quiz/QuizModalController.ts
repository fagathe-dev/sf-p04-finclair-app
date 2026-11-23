// =============================================================================
// QuizModalController.ts — Pilotage de la modale <dialog> de quiz pédagogique
// =============================================================================

import { computeScorePercentage, evaluateQuestion, resolvePassingScore } from './QuizEvaluator';
import { QuizStorage } from './QuizStorage';
import type { QuestionEvaluation, QuizDefinition, QuizQuestion } from './QuizTypes';

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const parseQuizPayload = (rawJson: string | undefined): QuizDefinition | null => {
  if (!rawJson) {
    return null;
  }

  try {
    const parsed: unknown = JSON.parse(rawJson);
    if (!isRecord(parsed) || !Array.isArray(parsed.questions)) {
      return null;
    }

    const questions: QuizQuestion[] = [];
    for (const item of parsed.questions) {
      if (!isRecord(item) || typeof item.question !== 'string' || !Array.isArray(item.options) || !Array.isArray(item.correct)) {
        continue;
      }

      const options = item.options.filter((opt): opt is string => typeof opt === 'string');
      const correct = item.correct.filter((idx): idx is number => typeof idx === 'number' && Number.isInteger(idx));
      if (options.length < 2 || correct.length === 0) {
        continue;
      }

      const type = item.type === 'multiple' || correct.length > 1 ? 'multiple' : 'single';
      const explanation = typeof item.explanation === 'string' ? item.explanation : '';

      questions.push({
        type,
        question: item.question,
        options,
        correct,
        explanation,
      });
    }

    if (questions.length === 0) {
      return null;
    }

    return {
      title: typeof parsed.title === 'string' && parsed.title.trim().length > 0 ? parsed.title : 'Validation des acquis',
      passing_score: typeof parsed.passing_score === 'number' ? parsed.passing_score : undefined,
      questions,
    };
  } catch {
    return null;
  }
};

export class QuizModalController {
  private readonly dialog: HTMLDialogElement;
  private readonly quizId: string;
  private readonly quiz: QuizDefinition;
  private readonly passingScore: number;

  private readonly stepLabelEl: HTMLElement | null;
  private readonly progressEl: HTMLElement | null;
  private readonly progressFillEl: HTMLElement | null;
  private readonly stageEl: HTMLElement | null;
  private readonly feedbackEl: HTMLElement | null;
  private readonly submitBtn: HTMLButtonElement | null;
  private readonly nextBtn: HTMLButtonElement | null;
  private readonly restartBtn: HTMLButtonElement | null;

  private currentIndex = 0;
  private correctCount = 0;
  private isCurrentEvaluated = false;
  private lastTrigger: HTMLElement | null = null;

  public constructor(dialog: HTMLDialogElement, quiz: QuizDefinition) {
    this.dialog = dialog;
    this.quizId = dialog.dataset.quizId ?? dialog.id;
    this.quiz = quiz;
    this.passingScore = resolvePassingScore(quiz.passing_score);

    this.stepLabelEl = dialog.querySelector<HTMLElement>('[data-quiz-step-label]');
    this.progressEl = dialog.querySelector<HTMLElement>('[data-quiz-progress]');
    this.progressFillEl = dialog.querySelector<HTMLElement>('[data-quiz-progress-fill]');
    this.stageEl = dialog.querySelector<HTMLElement>('[data-quiz-stage]');
    this.feedbackEl = dialog.querySelector<HTMLElement>('[data-quiz-feedback]');
    this.submitBtn = dialog.querySelector<HTMLButtonElement>('[data-quiz-submit]');
    this.nextBtn = dialog.querySelector<HTMLButtonElement>('[data-quiz-next]');
    this.restartBtn = dialog.querySelector<HTMLButtonElement>('[data-quiz-restart]');

    this.bindEvents();
    this.renderQuestion();
  }

  public static initAll(): void {
    QuizStorage.hydrateAllTriggers();

    const controllers = new Map<string, QuizModalController>();
    const dialogs = document.querySelectorAll<HTMLDialogElement>('dialog[data-quiz-modal]');

    for (const dialog of dialogs) {
      if (dialog.dataset.quizInitialized === 'true') {
        continue;
      }

      const quiz = parseQuizPayload(dialog.dataset.quizPayload);
      if (!quiz) {
        continue;
      }

      dialog.dataset.quizInitialized = 'true';
      controllers.set(dialog.id, new QuizModalController(dialog, quiz));
    }

    const openButtons = document.querySelectorAll<HTMLElement>('[data-quiz-open]');
    for (const button of openButtons) {
      if (button.dataset.quizBound === 'true') {
        continue;
      }
      button.dataset.quizBound = 'true';

      button.addEventListener('click', () => {
        const targetId = button.dataset.quizOpen ?? '';
        const controller = controllers.get(targetId);
        controller?.open(button);
      });
    }
  }

  public open(trigger?: HTMLElement): void {
    if (trigger) {
      this.lastTrigger = trigger;
    }

    if (!this.dialog.open) {
      this.dialog.showModal();
    }

    this.focusFirstOption();
  }

  public close(): void {
    if (this.dialog.open) {
      this.dialog.close();
    }
  }

  public restart(): void {
    this.currentIndex = 0;
    this.correctCount = 0;
    this.isCurrentEvaluated = false;
    this.renderQuestion();
    this.focusFirstOption();
  }

  private bindEvents(): void {
    this.dialog.addEventListener('click', (event: MouseEvent) => {
      const target = event.target as Element | null;
      if (event.target === this.dialog || target?.closest('[data-quiz-close]')) {
        this.close();
      }
    });

    this.dialog.addEventListener('close', () => {
      this.lastTrigger?.focus();
    });

    this.submitBtn?.addEventListener('click', () => {
      this.handleValidate();
    });

    this.nextBtn?.addEventListener('click', () => {
      this.handleNext();
    });

    this.restartBtn?.addEventListener('click', () => {
      this.restart();
    });
  }

  private renderQuestion(): void {
    const question = this.quiz.questions[this.currentIndex];
    if (!question || !this.stageEl) {
      return;
    }

    this.isCurrentEvaluated = false;
    const total = this.quiz.questions.length;
    const stepNumber = this.currentIndex + 1;

    if (this.stepLabelEl) {
      this.stepLabelEl.textContent = `Question ${stepNumber} / ${total}`;
    }

    this.updateProgressBar(stepNumber, total);
    this.clearFeedback();

    if (this.submitBtn) {
      this.submitBtn.hidden = false;
      this.submitBtn.disabled = true;
    }
    if (this.nextBtn) {
      this.nextBtn.hidden = true;
      this.nextBtn.textContent = stepNumber < total ? 'Question suivante' : 'Voir mon bilan';
    }
    if (this.restartBtn) {
      this.restartBtn.hidden = true;
    }

    this.stageEl.replaceChildren();

    const fieldset = document.createElement('fieldset');
    fieldset.className = 'fc-quiz-dialog__fieldset';

    const legend = document.createElement('legend');
    legend.className = 'fc-quiz-dialog__question';
    legend.textContent = question.question;
    fieldset.appendChild(legend);

    const hint = document.createElement('p');
    hint.className = 'fc-quiz-dialog__instruction';
    hint.textContent =
      question.type === 'multiple'
        ? 'Plusieurs réponses possibles — cochez toutes les affirmations exactes.'
        : 'Une seule réponse possible.';
    fieldset.appendChild(hint);

    const optionsList = document.createElement('div');
    optionsList.className = 'fc-quiz-dialog__options';

    const inputType = question.type === 'multiple' ? 'checkbox' : 'radio';
    const inputName = `quiz-${this.dialog.id}-q-${this.currentIndex}`;

    question.options.forEach((optionText, index) => {
      const label = document.createElement('label');
      label.className = 'fc-quiz-dialog__option';
      label.dataset.optionIndex = String(index);

      const input = document.createElement('input');
      input.type = inputType;
      input.name = inputName;
      input.value = String(index);
      input.className = 'fc-quiz-dialog__input';
      input.addEventListener('change', () => {
        this.syncOptionSelectionState();
      });

      const indicator = document.createElement('span');
      indicator.className = `fc-quiz-dialog__control fc-quiz-dialog__control--${inputType}`;
      indicator.setAttribute('aria-hidden', 'true');

      const textSpan = document.createElement('span');
      textSpan.className = 'fc-quiz-dialog__option-text';
      textSpan.textContent = optionText;

      const statusBadge = document.createElement('span');
      statusBadge.className = 'fc-quiz-dialog__option-tag';
      statusBadge.dataset.optionTag = '';
      statusBadge.hidden = true;

      label.append(input, indicator, textSpan, statusBadge);
      optionsList.appendChild(label);
    });

    fieldset.appendChild(optionsList);
    this.stageEl.appendChild(fieldset);
  }

  private syncOptionSelectionState(): void {
    if (this.isCurrentEvaluated || !this.stageEl) {
      return;
    }

    const labels = this.stageEl.querySelectorAll<HTMLLabelElement>('.fc-quiz-dialog__option');
    let checkedCount = 0;

    for (const label of labels) {
      const input = label.querySelector<HTMLInputElement>('input');
      const isChecked = Boolean(input?.checked);
      label.classList.toggle('is-selected', isChecked);
      if (isChecked) {
        checkedCount += 1;
      }
    }

    if (this.submitBtn) {
      this.submitBtn.disabled = checkedCount === 0;
    }
  }

  private getSelectedIndices(): number[] {
    if (!this.stageEl) {
      return [];
    }

    const checkedInputs = this.stageEl.querySelectorAll<HTMLInputElement>('.fc-quiz-dialog__input:checked');
    const indices: number[] = [];

    for (const input of checkedInputs) {
      const parsed = Number.parseInt(input.value, 10);
      if (Number.isInteger(parsed)) {
        indices.push(parsed);
      }
    }

    return indices;
  }

  private handleValidate(): void {
    const question = this.quiz.questions[this.currentIndex];
    if (!question || this.isCurrentEvaluated) {
      return;
    }

    const selected = this.getSelectedIndices();
    if (selected.length === 0) {
      return;
    }

    this.isCurrentEvaluated = true;
    const evaluation = evaluateQuestion(question, selected);

    if (evaluation.isCorrect) {
      this.correctCount += 1;
    }

    this.applyOptionEvaluationStyles(evaluation);
    this.renderFeedback(question, evaluation);

    if (this.submitBtn) {
      this.submitBtn.hidden = true;
    }
    if (this.nextBtn) {
      this.nextBtn.hidden = false;
      this.nextBtn.focus();
    }
  }

  private applyOptionEvaluationStyles(evaluation: QuestionEvaluation): void {
    if (!this.stageEl) {
      return;
    }

    const correctSet = new Set<number>(evaluation.correctIndices);
    const selectedSet = new Set<number>(evaluation.selectedIndices);
    const labels = this.stageEl.querySelectorAll<HTMLLabelElement>('.fc-quiz-dialog__option');

    for (const label of labels) {
      const index = Number.parseInt(label.dataset.optionIndex ?? '-1', 10);
      const input = label.querySelector<HTMLInputElement>('input');
      const tag = label.querySelector<HTMLElement>('[data-option-tag]');

      if (input) {
        input.disabled = true;
      }

      const isOptionCorrect = correctSet.has(index);
      const isOptionSelected = selectedSet.has(index);

      if (isOptionCorrect) {
        label.classList.add('is-correct');
        if (tag) {
          tag.hidden = false;
          tag.textContent = isOptionSelected ? '✓ Bonne réponse' : 'Bonne réponse attendue';
        }
      } else if (isOptionSelected) {
        label.classList.add('is-wrong');
        if (tag) {
          tag.hidden = false;
          tag.textContent = '✕ Incorrect';
        }
      } else {
        label.classList.add('is-muted');
      }
    }
  }

  private renderFeedback(question: QuizQuestion, evaluation: QuestionEvaluation): void {
    if (!this.feedbackEl) {
      return;
    }

    this.feedbackEl.replaceChildren();
    this.feedbackEl.hidden = false;
    this.feedbackEl.classList.toggle('is-correct', evaluation.isCorrect);
    this.feedbackEl.classList.toggle('is-wrong', !evaluation.isCorrect);

    const header = document.createElement('p');
    header.className = 'fc-quiz-dialog__feedback-title';
    header.textContent = evaluation.isCorrect
      ? '✓ Exact ! Vous avez trouvé la bonne réponse.'
      : '✕ Pas tout à fait. Voici l’explication à retenir :';
    this.feedbackEl.appendChild(header);

    if (question.explanation) {
      const body = document.createElement('p');
      body.className = 'fc-quiz-dialog__feedback-text';
      body.textContent = question.explanation;
      this.feedbackEl.appendChild(body);
    }
  }

  private clearFeedback(): void {
    if (!this.feedbackEl) {
      return;
    }

    this.feedbackEl.hidden = true;
    this.feedbackEl.classList.remove('is-correct', 'is-wrong');
    this.feedbackEl.replaceChildren();
  }

  private handleNext(): void {
    if (this.currentIndex + 1 < this.quiz.questions.length) {
      this.currentIndex += 1;
      this.renderQuestion();
      this.focusFirstOption();
      return;
    }

    this.renderSummary();
  }

  private renderSummary(): void {
    if (!this.stageEl) {
      return;
    }

    const total = this.quiz.questions.length;
    const percentage = computeScorePercentage(this.correctCount, total);
    const passed = percentage >= this.passingScore;

    const savedResult = QuizStorage.saveAttempt(
      this.quizId,
      this.correctCount,
      total,
      this.passingScore,
    );

    if (this.stepLabelEl) {
      this.stepLabelEl.textContent = `Bilan : ${this.correctCount} / ${total}`;
    }

    this.updateProgressBar(total, total);
    this.clearFeedback();

    if (this.submitBtn) {
      this.submitBtn.hidden = true;
    }
    if (this.nextBtn) {
      this.nextBtn.hidden = true;
    }
    if (this.restartBtn) {
      this.restartBtn.hidden = false;
    }

    this.stageEl.replaceChildren();

    const summary = document.createElement('div');
    summary.className = `fc-quiz-dialog__summary ${passed ? 'is-passed' : 'is-failed'}`;

    const scorePill = document.createElement('div');
    scorePill.className = 'fc-quiz-dialog__score-pill tabular';
    scorePill.textContent = `${this.correctCount} / ${total} (${percentage} %)`;
    summary.appendChild(scorePill);

    const heading = document.createElement('h3');
    heading.className = 'fc-quiz-dialog__summary-title';
    heading.textContent = passed
      ? 'Bravo, vos acquis sont validés !'
      : 'Encore un petit effort pour valider cet article';
    summary.appendChild(heading);

    const message = document.createElement('p');
    message.className = 'fc-quiz-dialog__summary-text';
    message.textContent = passed
      ? `Vous avez atteint ${percentage} % de bonnes réponses (seuil de validation : ${this.passingScore} %). Votre badge de réussite est enregistré sur cet appareil.`
      : `Vous avez obtenu ${percentage} % de bonnes réponses. Le seuil de validation est fixé à ${this.passingScore} %. N’hésitez pas à relire les points clés ou à relancer le quiz.`;
    summary.appendChild(message);

    const bestNote = document.createElement('p');
    bestNote.className = 'fc-quiz-dialog__summary-best tabular';
    bestNote.textContent = `Meilleur score enregistré : ${savedResult.bestScore} / ${savedResult.total} (${savedResult.percentage} %)`;
    summary.appendChild(bestNote);

    const actions = document.createElement('div');
    actions.className = 'fc-quiz-dialog__summary-actions';

    const inlineRestartBtn = document.createElement('button');
    inlineRestartBtn.type = 'button';
    inlineRestartBtn.className = 'ds-btn pill-btn pill-btn-primary';
    inlineRestartBtn.textContent = 'Refaire le quiz';
    inlineRestartBtn.addEventListener('click', () => {
      this.restart();
    });
    actions.appendChild(inlineRestartBtn);

    summary.appendChild(actions);
    this.stageEl.appendChild(summary);

    inlineRestartBtn.focus();
  }

  private updateProgressBar(currentStep: number, totalSteps: number): void {
    const safeTotal = Math.max(1, totalSteps);
    const safeStep = Math.min(Math.max(0, currentStep), safeTotal);
    const ratio = Math.round((safeStep / safeTotal) * 100);

    if (this.progressEl) {
      this.progressEl.setAttribute('aria-valuemax', String(safeTotal));
      this.progressEl.setAttribute('aria-valuenow', String(safeStep));
    }
    if (this.progressFillEl) {
      this.progressFillEl.style.inlineSize = `${ratio}%`;
    }
  }

  private focusFirstOption(): void {
    const firstInput = this.stageEl?.querySelector<HTMLInputElement>('.fc-quiz-dialog__input:not(:disabled)');
    firstInput?.focus();
  }
}
