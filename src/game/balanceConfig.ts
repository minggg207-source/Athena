export interface BalanceConfig {
  scale: {
    hpPerUnit: number;
    damagePerUnit: number;
    shieldPerUnit: number;
    healPerUnit: number;
  };
  combat: {
    armorConstant: number;
    agentRadius: number;
    defaultBasicAttackCooldown: number;
    hitstopOnHeavySec: number;
  };
}

export const DEFAULT_BALANCE_CONFIG: BalanceConfig = {
  scale: {
    hpPerUnit: 1,
    damagePerUnit: 1,
    shieldPerUnit: 1,
    healPerUnit: 1,
  },
  combat: {
    armorConstant: 100,
    agentRadius: 0.6,
    defaultBasicAttackCooldown: 0.85,
    hitstopOnHeavySec: 0.04,
  },
};
