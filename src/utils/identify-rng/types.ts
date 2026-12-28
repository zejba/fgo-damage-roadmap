import { Card } from '../../data/types';

export interface CardPerformance {
  id: string;
  card: Card;
  isCritical: boolean;
  starRate: number;
  dsr: number;
  npValue: number;
  atk: number;
  className: string;
  classAffinity: number;
  attributeAffinity: number;
  buffs: {
    atk: number;
    card: number;
    cardPower: number;
    cardIfCritical: number;
    noblePhantasm: number;
    critical: number;
    sp: number;
    damageSpecial: number;
    specialDef: number;
    npValueUp: number;
    npSuperEffectiveCorrection: number;
    damagePlus: number;
    starGet: number;
  };
  hitDistribution: number[];
  randCounts: {
    beforeDamage: number;
    afterDamage: number;
  };
}
