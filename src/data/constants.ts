export const SILVER_ATK_FOU_MAX = 1000;
export const GOLD_ATK_FOU_MAX = 1000;
export const GRAND_SERVANT_ATK_BONUS = 1000;

export const BUSTER_CHAIN_CONSTANT_DAMAGE_COEFFICIENT = 0.2;
export const EXTRA_DAMAGE_COEFFICIENT = {
  default: 2,
  chain: 3.5
} as const;
export const CRITICAL_DAMAGE_COEFFICIENT = 2;

export const CARD_CORRECTION_VALUES = {
  buster: 1.5,
  arts: 1,
  quick: 0.8,
  extra: 0.625
} as const;

export const SELECT_ORDER_COEFFICIENT = 0.2;

export const DEFAULT_FORM_BORDER_COLOR = '#8b8b8b';

export const BUFF_AMOUNT_LIMITS = {
  atkBuff: 400,
  cardBuff: 400,
  npBuff: 500,
  crBuff: 500,
  npOrCrBuff: 500,
  spBuff: 1000
} as const;

export const FIRST_BONUS_BUSTER_DAMAGE = 0.5;

export const FIRST_BONUS_ARTS_NP = 1;

export const FIRST_BONUS_QUICK_STAR = 0.2;
