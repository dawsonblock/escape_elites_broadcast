export const GameplayConfig = {
  player: {
    radius: 14,
    maxSpeed: 184,
    acceleration: 780,
    friction: 9.2,
    sneakSpeedMultiplier: 0.5,
    sneakAccelerationMultiplier: 0.55
  },
  interaction: {
    evidenceUsePadding: 8,
    doorPadding: 22,
    terminalPadding: 30,
    towerPadding: 20
  },
  relay: {
    hackGainPerSecond: 30,
    suspicionGainPerSecond: 5,
    decayPerSecond: 8,
    lockedDecayPerSecond: 10
  },
  signal: {
    evidenceGain: 12,
    evidenceCap: 75,
    relayCompleteSignal: 92,
    broadcastGainPerSecond: 32
  },
  state: {
    maxSuspicion: 100,
    transitionSeconds: 1.2
  }
} as const;
