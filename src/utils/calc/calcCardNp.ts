import { FIRST_BONUS_ARTS_NP } from '../../data/constants';
import { Card, CardColor } from '../../data/types';
import { f32 } from './float32bit';

interface CardNpCalculationInput {
  selectedColors: [CardColor, CardColor, CardColor];
  nth: number;
  card: Card;
  isCritical: boolean;
  overKillCount: number;
  npColor: CardColor;
  cardBuff: number;
  cardIfCriticalBuff: number;
  npGain: number;
  dtdr: number;
  npGetBuff: number;
  hitCount: number;
}

export function calcCardNp(input: CardNpCalculationInput): number {
  const isCrit = input.card.category === 'normal' && input.isCritical;
  const isNP = input.card.category === 'noblePhantasm';

  const offensiveNPRate = input.npGain;

  const isMighty =
    input.selectedColors[0] !== input.selectedColors[1] &&
    input.selectedColors[1] !== input.selectedColors[2] &&
    input.selectedColors[0] !== input.selectedColors[2];
  const isArtsFirst = input.selectedColors[0] === 'arts';
  const firstCardBonus = !isNP && (isMighty || isArtsFirst) ? f32(FIRST_BONUS_ARTS_NP / 1000) : 0;

  const cardNpValue = f32(getNpCorrectionValue(input.card, input.nth) / 1000);
  const cardMod = f32((input.cardBuff + (isCrit ? input.cardIfCriticalBuff : 0)) / 1000);
  const enemyServerMod = f32(input.dtdr / 1000);
  const npChargeRateMod = f32(input.npGetBuff / 1000);
  const criticalModifier = isCrit ? 2 : 1;

  const perHit = calcCore({
    offensiveNPRate,
    firstCardBonus,
    cardNpValue,
    cardMod,
    enemyServerMod,
    npChargeRateMod,
    criticalModifier
  });

  const overKillCount = Math.min(input.overKillCount, input.hitCount);

  const total = perHit * (input.hitCount - overKillCount) + perHit * Math.floor(f32(overKillCount * 1.5));
  return total;
}

function getNpCorrectionValue(card: Card, nth: number) {
  if (card.category === 'extra') {
    return 1000;
  }
  if (card.category === 'noblePhantasm') {
    if (card.color === 'arts') {
      return 3000;
    }
    if (card.color === 'quick') {
      return 1000;
    }
  }
  if (card.color === 'arts') {
    const value = [3000, 4500, 6000][nth - 1];
    if (value === undefined) {
      throw new Error('Invalid nth value for arts normal card');
    }
    return value;
  }
  if (card.color === 'quick') {
    const value = [1000, 1500, 2000][nth - 1];
    if (value === undefined) {
      throw new Error('Invalid nth value for quick normal card');
    }
    return value;
  }
  return 0;
}

function calcCore({
  offensiveNPRate,
  firstCardBonus,
  cardNpValue,
  cardMod,
  enemyServerMod,
  npChargeRateMod,
  criticalModifier
}: {
  offensiveNPRate: number;
  firstCardBonus: number;
  cardNpValue: number;
  cardMod: number;
  enemyServerMod: number;
  npChargeRateMod: number;
  criticalModifier: number;
}) {
  return Math.floor(
    f32(
      f32(
        f32(
          f32(offensiveNPRate * f32(firstCardBonus + f32(cardNpValue * Math.max(f32(1 + cardMod), 0)))) * enemyServerMod
        ) * Math.max(f32(1 + npChargeRateMod), 0)
      ) * criticalModifier
    )
  );
}
