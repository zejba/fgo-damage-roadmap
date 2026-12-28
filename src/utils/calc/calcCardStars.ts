import { FIRST_BONUS_QUICK_STAR } from '../../data/constants';
import { Card, CardColor } from '../../data/types';
import { f32 } from './float32bit';

export interface CardStarCalculationInput {
  selectedColors: [CardColor, CardColor, CardColor];
  nth: number;
  card: Card;
  isCritical: boolean;
  overKillCount: number;
  cardBuff: number;
  cardIfCriticalBuff: number;
  starRate: number;
  dsr: number;
  starGetBuff: number;
  hitCount: number;
}

interface StarCalculationResult {
  min: number;
  max: number;
  noOverkillRate: number;
  overKillRate: number;
}

export function calcCardStars(input: CardStarCalculationInput): StarCalculationResult {
  const isCrit = input.card.category === 'normal' && input.isCritical;
  const isNP = input.card.category === 'noblePhantasm';

  const baseStarRate = f32(input.starRate / 1000);

  const isMighty =
    input.selectedColors[0] !== input.selectedColors[1] &&
    input.selectedColors[1] !== input.selectedColors[2] &&
    input.selectedColors[0] !== input.selectedColors[2];
  const isQuickFirst = input.selectedColors[0] === 'quick';
  const firstCardBonus = !isNP && (isMighty || isQuickFirst) ? f32(FIRST_BONUS_QUICK_STAR / 1000) : 0;

  const cardStarValue = f32(getStarCorrectionValue(input.card, input.nth) / 1000);
  const cardMod = f32((input.cardBuff + (isCrit ? input.cardIfCriticalBuff : 0)) / 1000);
  const serverRate = f32(input.dsr / 1000);
  const starDropMod = f32(input.starGetBuff / 1000);
  const enemyStarDropMod = 0;
  const criticalModifier = isCrit ? f32(200 / 1000) : 0;

  const dropChancePerHit = calcCore({
    baseStarRate,
    firstCardBonus,
    cardStarValue,
    cardMod,
    serverRate,
    starDropMod,
    enemyStarDropMod,
    criticalModifier
  });

  const overKillCount = Math.min(input.overKillCount, input.hitCount);
  const overKillRate = Math.floor(Math.max(Math.min(f32(dropChancePerHit + f32(300 / 1000)), 3), 0) * 10000);
  const noOverkillRate = Math.floor(Math.max(Math.min(dropChancePerHit, 3), 0) * 10000);
  const overKillStarCount = calcCount(overKillRate);
  const noOverkillStarCount = calcCount(noOverkillRate);
  const min = overKillStarCount.min * overKillCount + noOverkillStarCount.min * (input.hitCount - overKillCount);
  const max = overKillStarCount.max * overKillCount + noOverkillStarCount.max * (input.hitCount - overKillCount);

  return {
    min,
    max,
    overKillRate,
    noOverkillRate
  };
}

function calcCount(dropChance: number): { min: number; max: number } {
  const base = dropChance === 30000 ? 3 : dropChance >= 20001 ? 2 : dropChance >= 10001 ? 1 : 0;
  const random = dropChance === 30000 || dropChance === 20000 || dropChance === 10000 || dropChance === 0 ? 0 : 1;
  return { min: base, max: base + random };
}

function getStarCorrectionValue(card: Card, nth: number) {
  if (card.category === 'extra') {
    return 1000;
  }
  if (card.category === 'noblePhantasm') {
    if (card.color === 'buster') {
      return 100;
    }
    if (card.color === 'quick') {
      return 800;
    }
  }
  if (card.category === 'normal' && card.color === 'buster') {
    const value = [100, 150, 200][nth - 1];
    if (value === undefined) {
      throw new Error('Invalid nth value for buster normal card');
    }
    return value;
  }
  if (card.category === 'normal' && card.color === 'quick') {
    const value = [800, 1300, 1800][nth - 1];
    if (value === undefined) {
      throw new Error('Invalid nth value for quick normal card');
    }
    return value;
  }
  return 0;
}

function calcCore({
  baseStarRate,
  firstCardBonus,
  cardStarValue,
  cardMod,
  serverRate,
  starDropMod,
  enemyStarDropMod,
  criticalModifier
}: {
  baseStarRate: number;
  firstCardBonus: number;
  cardStarValue: number;
  cardMod: number;
  serverRate: number;
  starDropMod: number;
  enemyStarDropMod: number;
  criticalModifier: number;
}) {
  return f32(
    f32(
      f32(
        f32(f32(f32(baseStarRate + firstCardBonus) + f32(cardStarValue * Math.max(f32(1 + cardMod), 0))) + serverRate) +
          starDropMod
      ) + enemyStarDropMod
    ) + criticalModifier
  );
}
