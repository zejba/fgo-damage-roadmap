import {
  FIRST_BONUS_BUSTER_DAMAGE,
  EXTRA_DAMAGE_COEFFICIENT,
  CRITICAL_DAMAGE_COEFFICIENT,
  BUSTER_CHAIN_CONSTANT_DAMAGE_COEFFICIENT,
  CARD_CORRECTION_VALUES,
  SELECT_ORDER_COEFFICIENT
} from '../../data/constants';
import { CardColor, CardType, CardCategory } from '../../data/types';

interface CardDamageBuffs {
  atk: number;
  card: number;
  cardPower: number;
  /**
   * クリティカル攻撃耐性ダウン（カズラ s1 など）
   */
  cardIfCritical: number;
  noblePhantasm: number;
  critical: number;
  special: number;
  specialDef: number;
  npValueUp: number;
  npSuperEffectiveCorrection: number;
  damagePlus: number;
}

interface CardDamageCalculationInput {
  selectedColors: [CardColor, CardColor, CardColor];
  cardIndex: number;
  cardType: CardType;
  isCritical: boolean;
  npColor: CardColor;
  npValue: number;
  correctedAtk: number;
  classAffinity: number;
  attributeAffinity: number;
  buffs: CardDamageBuffs;
}

interface CardDamageCalculationResult {
  baseDamage: number;
  constantDamage: number;
  damageCoefficient: number;
  cardCorrectionValue: number;
  totalCardBuff: number;
}

export function calcCardDamage(input: CardDamageCalculationInput): CardDamageCalculationResult {
  const { cardType, buffs } = input;
  const cardCategory: CardCategory =
    cardType === 'noblePhantasm' ? 'noblePhantasm' : cardType === 'extra' ? 'extra' : 'normal';
  const fixedIsCritical = cardType !== 'extra' && cardType !== 'noblePhantasm' && input.isCritical;

  const isMighty =
    input.selectedColors[0] !== input.selectedColors[1] &&
    input.selectedColors[1] !== input.selectedColors[2] &&
    input.selectedColors[0] !== input.selectedColors[2];

  const firstBusterBonus = isMighty || input.selectedColors[0] === 'buster' ? FIRST_BONUS_BUSTER_DAMAGE : 0;

  const isChain = input.selectedColors.every((color) => color === input.selectedColors[0]);
  const isBusterChain = input.selectedColors.every((color) => color === 'buster');

  let damageCoefficient = 1;
  if (cardCategory === 'noblePhantasm') {
    damageCoefficient = (input.npValue + buffs.npValueUp) / 100;
    if (buffs.npSuperEffectiveCorrection !== 0) {
      damageCoefficient *= buffs.npSuperEffectiveCorrection / 100;
    }
  } else if (cardCategory === 'extra') {
    damageCoefficient = isChain ? EXTRA_DAMAGE_COEFFICIENT.chain : EXTRA_DAMAGE_COEFFICIENT.default;
  } else if (fixedIsCritical) {
    damageCoefficient = CRITICAL_DAMAGE_COEFFICIENT;
  }

  const cardCorrectionValue = getCardCorrectionValue(cardType, input.npColor, input.cardIndex + 1);
  const totalCardBuff = Math.max(buffs.card + buffs.cardPower + (fixedIsCritical ? buffs.cardIfCritical : 0) - 1);
  const constantDamage =
    buffs.damagePlus +
    (cardCategory === 'normal' && isBusterChain ? BUSTER_CHAIN_CONSTANT_DAMAGE_COEFFICIENT * input.correctedAtk : 0);

  return {
    baseDamage: calcBase(
      input.correctedAtk,
      damageCoefficient,
      cardCorrectionValue,
      totalCardBuff,
      cardCategory === 'noblePhantasm' ? 0 : firstBusterBonus,
      input.classAffinity,
      input.attributeAffinity,
      buffs.atk,
      cardCategory === 'noblePhantasm' ? buffs.noblePhantasm : fixedIsCritical ? buffs.critical : 0,
      buffs.special,
      buffs.specialDef
    ),
    constantDamage,
    damageCoefficient,
    cardCorrectionValue,
    totalCardBuff
  };
}

// damageCoefficient は宝具なら倍率(特攻込み)、通常攻撃なら1、クリティカルなら2、EXなら2or3.5
function calcBase(
  atk: number,
  damageCoefficient: number,
  cardCorrectionValue: number,
  cardBuff: number,
  firstBusterBonus: number,
  classAffinity: number,
  attributeAffinity: number,
  atkBuff: number,
  npOrCriticalBuff: number,
  specialBuff: number,
  specialDef: number
) {
  const result =
    atk *
    0.23 *
    damageCoefficient *
    (cardCorrectionValue * (1 + cardBuff) + firstBusterBonus) *
    classAffinity *
    attributeAffinity *
    (1 + atkBuff) *
    (1 + npOrCriticalBuff + specialBuff) *
    (1 - specialDef);
  return result;
}

function getCardCorrectionValue(type: CardType, npColor: CardColor, nth: number) {
  return (
    CARD_CORRECTION_VALUES[type === 'noblePhantasm' ? npColor : type] *
    (type === 'noblePhantasm' ? 1 : 1 + (nth - 1) * SELECT_ORDER_COEFFICIENT)
  );
}
