// =============================================================================
// QuizTypes.ts — Contrats de données du module de Quiz de validation des acquis
// =============================================================================

export type QuizQuestionType = 'single' | 'multiple';

export interface QuizQuestion {
  readonly type: QuizQuestionType;
  readonly question: string;
  readonly options: readonly string[];
  readonly correct: readonly number[];
  readonly explanation: string;
}

export interface QuizDefinition {
  readonly title: string;
  readonly passing_score?: number;
  readonly questions: readonly QuizQuestion[];
}

export interface QuestionEvaluation {
  readonly isCorrect: boolean;
  readonly selectedIndices: readonly number[];
  readonly correctIndices: readonly number[];
  readonly missedCorrectIndices: readonly number[];
  readonly wrongSelectedIndices: readonly number[];
}

export interface SavedQuizResult {
  readonly bestScore: number;
  readonly total: number;
  readonly percentage: number;
  readonly passed: boolean;
  readonly updatedAt: string;
}

export type QuizProgressMap = Record<string, SavedQuizResult>;
