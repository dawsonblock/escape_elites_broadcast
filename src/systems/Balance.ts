import type { BalanceProfile, Difficulty } from "../core/types";

export function getBalanceProfile(difficulty: Difficulty): BalanceProfile {
  if (difficulty === "easy") {
    return {
      suspicionSeenRate: 25,
      suspicionNearRate: 11,
      suspicionDecayRate: 23,
      hackTimeBonus: 6,
      hackPenaltyMultiplier: 0.7
    };
  }

  if (difficulty === "hard") {
    return {
      suspicionSeenRate: 48,
      suspicionNearRate: 24,
      suspicionDecayRate: 12,
      hackTimeBonus: -5,
      hackPenaltyMultiplier: 1.4
    };
  }

  return {
    suspicionSeenRate: 37,
    suspicionNearRate: 17,
    suspicionDecayRate: 17,
    hackTimeBonus: 0,
    hackPenaltyMultiplier: 1
  };
}
