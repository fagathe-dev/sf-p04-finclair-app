// =============================================================================
// Registre des simulateurs : clé data-simulator (App\Enum\Simulator) → adaptateur
// =============================================================================

import { cashVsCredit, consumerCredit } from './consumer';
import { borrowingCapacity, bridgeLoan, mortgageAmortization, mortgageBuyback, notaryFees, taegUsury } from './mortgage';
import { compoundInterest, savingsGoal, savingsImpact, savingsLivretsPel } from './savings';
import { SimulatorDefinition } from './types';

export const SIMULATORS: Record<string, SimulatorDefinition> = {
  'borrowing-capacity': borrowingCapacity,
  'mortgage-amortization': mortgageAmortization,
  'taeg-usury': taegUsury,
  'mortgage-buyback': mortgageBuyback,
  'bridge-loan': bridgeLoan,
  'notary-fees': notaryFees,
  'consumer-credit': consumerCredit,
  'cash-vs-credit': cashVsCredit,
  'savings-livrets-pel': savingsLivretsPel,
  'savings-impact': savingsImpact,
  'compound-interest': compoundInterest,
  'savings-goal': savingsGoal,
};

export * from './types';
