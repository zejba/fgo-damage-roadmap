export interface Buff {
  id: string;
  name: string;
  type: BuffType;
  amount: number | null;
  turn: number;
  count: number;
}

export interface BuffSet {
  id: string;
  name: string;
  buffs: Buff[];
}

export interface CardParams {
  type: CardType;
  isCritical: boolean;
  damageJudgement: DamageJudgement;
  overKillCount: number | null;
}

export interface TurnParams {
  classAffinity: number;
  attributeAffinity: number;
  targetDamage: number | null;
  dtdr: number | null;
  dsr: number | null;
}

export interface CardFormValue {
  params: CardParams;
  buffs: Buff[];
}

export interface TurnFormValue {
  id: string;
  params: TurnParams;
  buffs: Buff[];
  card1: CardFormValue;
  card2: CardFormValue;
  card3: CardFormValue;
  card4: CardFormValue;
}

export type DamageJudgement = 'default' | 'noDamage' | 'nothing';

export type ServantClass =
  | 'saber'
  | 'archer'
  | 'lancer'
  | 'rider'
  | 'caster'
  | 'assassin'
  | 'berserker'
  | 'ruler'
  | 'avenger'
  | 'alterEgo'
  | 'moonCancer'
  | 'pretender'
  | 'foreigner'
  | 'shielder'
  | 'beast';

export type ServantAttribute = 'sky' | 'earth' | 'human' | 'star' | 'beast';

export type BuffType =
  | 'atkBuff'
  | 'busterBuff'
  | 'busterPowerBuff'
  | 'artsBuff'
  | 'artsPowerBuff'
  | 'quickBuff'
  | 'quickPowerBuff'
  | 'extraBuff'
  | 'extraPowerBuff'
  | 'noblePhantasmBuff'
  | 'criticalBuff'
  | 'busterCriticalBuff'
  | 'artsCriticalBuff'
  | 'quickCriticalBuff'
  | 'spBuff'
  | 'cardCriticalBuff'
  | 'npSuperEffectiveCorrection'
  | 'npValueUp'
  | 'spDef'
  | 'damagePlus'
  | 'npGetBuff'
  | 'starGetBuff'
  | 'damageSpecialBuff';

export type CardColor = 'buster' | 'arts' | 'quick';

export type CardType = 'buster' | 'arts' | 'quick' | 'noblePhantasm' | 'extra';

export type SelectableCardType = 'buster' | 'arts' | 'quick' | 'noblePhantasm';

export type CardCategory = 'normal' | 'noblePhantasm' | 'extra';

export type CardInitial = 'B' | 'A' | 'Q' | 'N' | 'EX';

export type Card =
  | {
      category: 'normal';
      color: CardColor;
    }
  | {
      category: 'noblePhantasm';
      color: CardColor;
    }
  | {
      category: 'extra';
      color: 'extra';
    };

export interface DamageCalcFormValue {
  title: string;
  servantClass: ServantClass;
  servantAttribute: ServantAttribute;
  servantAtk: number | null;
  craftEssenceAtk: number | null;
  npColor: CardColor;
  npValue: number | null;
  footprintB: number | null;
  footprintA: number | null;
  footprintQ: number | null;
  npGain: number | null;
  starRate: number | null;
  hitCountN: number | null;
  hitCountB: number | null;
  hitCountA: number | null;
  hitCountQ: number | null;
  hitCountEX: number | null;
  startingBuffs: Buff[];
  turns: TurnFormValue[];
  isColored: boolean;
  isNpStarCalculated: boolean;
}
