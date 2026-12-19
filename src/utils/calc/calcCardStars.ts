import { FIRST_BONUS_QUICK_STAR } from '../../data/constants';
import { CardColor, CardType } from '../../data/types';

interface CardStarCalculationInput {
  selectedColors: [CardColor, CardColor, CardColor];
  cardIndex: number;
  cardType: CardType;
  isCritical: boolean;
  overKillCount: number;
  npColor: CardColor;
  cardBuff: number;
  cardCriticalBuff: number;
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
  const fixedIsCritical = input.cardType !== 'extra' && input.cardType !== 'noblePhantasm' && input.isCritical;
  const cardBuff = Math.max(input.cardBuff + (fixedIsCritical ? input.cardCriticalBuff : 0), -1);
  const isMighty =
    input.selectedColors[0] !== input.selectedColors[1] &&
    input.selectedColors[1] !== input.selectedColors[2] &&
    input.selectedColors[0] !== input.selectedColors[2];

  const firstBonusQ = isMighty || input.selectedColors[0] === 'quick' ? FIRST_BONUS_QUICK_STAR : 0;

  const firstBonus = input.cardType === 'noblePhantasm' ? 0 : firstBonusQ;
  return starGetCalc(
    input.starRate / 100,
    getStarCorrectionValue(input.cardType, input.npColor, input.cardIndex + 1),
    cardBuff,
    firstBonus,
    input.dsr / 100,
    input.starGetBuff,
    fixedIsCritical,
    input.hitCount,
    input.overKillCount
  );
}

//スター計算
function starGetCalc(
  starRate: number,
  cardStarCorr: number,
  cardbuff: number,
  fb: number,
  dsr: number,
  stargetbuff: number,
  isCr: boolean,
  hit: number,
  ovk: number
): StarCalculationResult {
  const fixedOvk = ovk > hit ? hit : ovk;
  let sr = starRate + cardStarCorr * (1 + cardbuff) + fb + dsr + stargetbuff + (isCr ? 0.2 : 0);
  const result: StarCalculationResult = {
    min: 0,
    max: 0,
    noOverkillRate: 0,
    overKillRate: 0
  };
  //発生率
  // オバキル0
  result.noOverkillRate = Math.min(sr, 3);
  // オバキル全部
  result.overKillRate = Math.min(sr + 0.3, 3);

  sr = result.overKillRate;
  for (let i = 1; i <= hit; i++) {
    if (i === fixedOvk + 1) {
      sr = result.noOverkillRate;
    }
    sr = Math.max(sr, 0);
    if (sr >= 3) {
      result.min += 3;
    } else {
      result.min += Math.floor(sr);
      if (sr % 1 !== 0) {
        result.max += 1;
      }
    }
  }
  result.max += result.min;
  result.noOverkillRate = Math.floor(Math.max(result.noOverkillRate, 0) * 1000) / 10;
  result.overKillRate = Math.floor(Math.max(result.overKillRate, 0) * 1000) / 10;
  return result;
}

function getStarCorrectionValue(type: CardType, npColor: CardColor, nth: number) {
  if (type === 'extra') {
    return 1;
  }
  if (type === 'noblePhantasm') {
    if (npColor === 'buster') {
      return 0.1;
    }
    if (npColor === 'quick') {
      return 0.8;
    }
  }
  if (type === 'buster') {
    return 0.05 + nth * 0.05;
  }
  if (type === 'quick') {
    return 0.3 + nth * 0.5;
  }
  return 0;
}
