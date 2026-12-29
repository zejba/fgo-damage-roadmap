import {
  FIRST_BONUS_BUSTER_DAMAGE,
  EXTRA_DAMAGE_COEFFICIENT,
  CRITICAL_DAMAGE_COEFFICIENT,
  BUSTER_CHAIN_CONSTANT_DAMAGE_COEFFICIENT
} from '../../data/constants';
import { CardColor, Card } from '../../data/types';
import { getClassAtkCorrectionValue } from '../getClassAtkCorrectionValue';
import { f32 } from './float32bit';

export interface CardDamageBuffs {
  atk: number;
  card: number;
  cardPower: number;
  /**
   * クリティカル攻撃耐性ダウン（カズラ s1 など）
   */
  cardIfCritical: number;
  noblePhantasm: number;
  critical: number;
  sp: number;
  /**
   * 特殊威力アップ（戴冠戦など）
   */
  damageSpecial: number;
  specialDef: number;
  npValueUp: number;
  npSuperEffectiveCorrection: number;
  damagePlus: number;
}

export interface CardDamageCalculationInput {
  selectedColors: [CardColor, CardColor, CardColor];
  nth: number;
  className: string;
  isCritical: boolean;
  card: Card;
  npValue: number;
  atk: number;
  classAffinity: number;
  attributeAffinity: number;
  buffs: CardDamageBuffs;
}

export interface CardDamageCalculationResult {
  rawBaseDamage: number;
  rawConstantDamage: number;
  damageMed: number;
  damageMin: number;
  damageMax: number;
  calcRandomDamage: (randomModifier: number) => number;
}

export function calcCardDamage(input: CardDamageCalculationInput): CardDamageCalculationResult {
  const isCrit = input.card.category === 'normal' && input.isCritical;
  const isNP = input.card.category === 'noblePhantasm';
  const npDamageMultiplier = isNP ? f32((input.npValue + input.buffs.npValueUp) / 1000) : 1;

  const isMighty =
    input.selectedColors[0] !== input.selectedColors[1] &&
    input.selectedColors[1] !== input.selectedColors[2] &&
    input.selectedColors[0] !== input.selectedColors[2];
  const isBusterFirst = input.selectedColors[0] === 'buster';
  const isSameColorChain = input.selectedColors.every((color) => color === input.selectedColors[0]);
  const isBusterChain = isBusterFirst && isSameColorChain;

  const firstCardBonus = !isNP && (isMighty || isBusterFirst) ? f32(FIRST_BONUS_BUSTER_DAMAGE / 1000) : 0;
  const cardDamageValue = f32(getCardDamageValue(input.card, input.nth) / 1000);
  const cardMod = f32((input.buffs.card + input.buffs.cardPower + (isCrit ? input.buffs.cardIfCritical : 0)) / 1000);
  const classAtkBonus = f32(getClassAtkCorrectionValue(input.className) / 1000);
  const triangleModifier = f32(input.classAffinity);
  const attributeModifier = f32(input.attributeAffinity);
  const atkMod = f32(input.buffs.atk / 1000);
  const defMod = 0;
  const criticalModifier = isCrit ? f32(CRITICAL_DAMAGE_COEFFICIENT / 1000) : 1;
  const extraCardModifier =
    input.card.category === 'extra'
      ? isSameColorChain
        ? f32(EXTRA_DAMAGE_COEFFICIENT.chain / 1000)
        : f32(EXTRA_DAMAGE_COEFFICIENT.default / 1000)
      : 1;
  const specialDefMod = f32(input.buffs.specialDef / 1000);
  const powerMod = f32(input.buffs.sp / 1000);
  const selfDamageMod = 0;
  const critDamageMod = isCrit ? f32(input.buffs.critical / 1000) : 0;
  const npDamageMod = isNP ? f32(input.buffs.noblePhantasm / 1000) : 0;
  const damageSpecialMod = f32(input.buffs.damageSpecial / 1000);
  const superEffectiveModifier = isNP ? f32(input.buffs.npSuperEffectiveCorrection / 1000) : 1;
  const dmgPlusAdd = input.buffs.damagePlus;
  const selfDmgCutAdd = 0;
  const busterChainMod =
    input.card.category === 'normal' && isBusterChain ? f32(BUSTER_CHAIN_CONSTANT_DAMAGE_COEFFICIENT / 1000) : 0;

  return calcCore({
    servantAtk: input.atk,
    npDamageMultiplier,
    firstCardBonus,
    cardDamageValue,
    cardMod,
    classAtkBonus,
    triangleModifier,
    attributeModifier,
    atkMod,
    defMod,
    criticalModifier,
    extraCardModifier,
    specialDefMod,
    powerMod,
    selfDamageMod,
    critDamageMod,
    npDamageMod,
    damageSpecialMod,
    superEffectiveModifier,
    dmgPlusAdd,
    selfDmgCutAdd,
    busterChainMod
  });
}

function getCardDamageValue(card: Card, nth: number) {
  if (card.category === 'extra') {
    return 1000;
  }
  if (card.category === 'noblePhantasm') {
    if (card.color === 'buster') {
      return 1500;
    }
    if (card.color === 'quick') {
      return 800;
    }
    if (card.color === 'arts') {
      return 1000;
    }
  }
  if (card.color === 'buster') {
    const value = [1500, 1800, 2100][nth - 1];
    if (value === undefined) {
      throw new Error('Invalid nth value for buster normal card');
    }
    return value;
  }
  if (card.color === 'quick') {
    const value = [800, 960, 1120][nth - 1];
    if (value === undefined) {
      throw new Error('Invalid nth value for quick normal card');
    }
    return value;
  }
  if (card.color === 'arts') {
    const value = [1000, 1200, 1400][nth - 1];
    if (value === undefined) {
      throw new Error('Invalid nth value for arts normal card');
    }
    return value;
  }
  throw new Error('Invalid card color or category');
}

function calcCore({
  servantAtk,
  npDamageMultiplier,
  firstCardBonus,
  cardDamageValue,
  cardMod,
  classAtkBonus,
  triangleModifier,
  attributeModifier,
  atkMod,
  defMod,
  criticalModifier,
  extraCardModifier,
  specialDefMod,
  powerMod,
  selfDamageMod,
  critDamageMod,
  npDamageMod,
  damageSpecialMod,
  superEffectiveModifier,
  dmgPlusAdd,
  selfDmgCutAdd,
  busterChainMod
}: {
  servantAtk: number;
  npDamageMultiplier: number;
  firstCardBonus: number;
  cardDamageValue: number;
  cardMod: number;
  classAtkBonus: number;
  triangleModifier: number;
  attributeModifier: number;
  atkMod: number;
  defMod: number;
  criticalModifier: number;
  extraCardModifier: number;
  specialDefMod: number;
  powerMod: number;
  selfDamageMod: number;
  critDamageMod: number;
  npDamageMod: number;
  damageSpecialMod: number;
  superEffectiveModifier: number;
  dmgPlusAdd: number;
  selfDmgCutAdd: number;
  busterChainMod: number;
}) {
  const beforeRandom = f32(
    f32(
      f32(
        f32(
          f32(servantAtk * npDamageMultiplier) *
            f32(firstCardBonus + f32(cardDamageValue * Math.max(f32(1 + cardMod), 0)))
        ) * classAtkBonus
      ) * triangleModifier
    ) * attributeModifier
  );
  const afterRandomFn = (v: number) => {
    return f32(
      f32(
        f32(
          f32(
            f32(
              f32(f32(f32(f32(v) * f32(0.23)) * Math.max(f32(f32(1 + atkMod) - defMod), 0)) * criticalModifier) *
                extraCardModifier
            ) * Math.max(f32(1 - specialDefMod), 0)
          ) * Math.max(f32(f32(f32(f32(1 + powerMod) + selfDamageMod) + critDamageMod) + npDamageMod), 0.001)
        ) * Math.max(f32(1 + damageSpecialMod), 0.001)
      ) * f32(1 + f32(superEffectiveModifier - 1))
    );
  };
  const baseDamage = afterRandomFn(beforeRandom);
  const addConstantDamage = (baseDamage: number) => {
    return f32(f32(f32(f32(baseDamage) + dmgPlusAdd) + selfDmgCutAdd) + f32(servantAtk * busterChainMod));
  };
  return {
    rawBaseDamage: baseDamage,
    rawConstantDamage: addConstantDamage(0),
    damageMed: Math.floor(addConstantDamage(baseDamage)),
    damageMax: Math.floor(addConstantDamage(baseDamage * f32(1.099))),
    damageMin: Math.floor(addConstantDamage(baseDamage * f32(0.9))),
    calcRandomDamage: (randomModifier: number) =>
      Math.floor(addConstantDamage(afterRandomFn(f32(beforeRandom * f32(randomModifier)))))
  };
}
