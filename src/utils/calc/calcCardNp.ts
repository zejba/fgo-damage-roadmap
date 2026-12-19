import { FIRST_BONUS_ARTS_NP } from '../../data/constants';
import { CardColor, CardType } from '../../data/types';

interface CardNpCalculationInput {
  selectedColors: [CardColor, CardColor, CardColor];
  cardIndex: number;
  cardType: CardType;
  isCritical: boolean;
  overKillCount: number;
  npColor: CardColor;
  cardBuff: number;
  cardCriticalBuff: number;
  npGain: number;
  dtdr: number;
  npGetBuff: number;
  hitCount: number;
}

export function calcCardNp(input: CardNpCalculationInput): number {
  const fixedIsCritical = input.cardType !== 'extra' && input.cardType !== 'noblePhantasm' && input.isCritical;
  const cardBuff = Math.max(input.cardBuff + (fixedIsCritical ? input.cardCriticalBuff : 0), -1);
  const isMighty =
    input.selectedColors[0] !== input.selectedColors[1] &&
    input.selectedColors[1] !== input.selectedColors[2] &&
    input.selectedColors[0] !== input.selectedColors[2];

  const firstBonusA = isMighty || input.selectedColors[0] === 'arts' ? FIRST_BONUS_ARTS_NP : 0;

  const firstBonus = input.cardType === 'noblePhantasm' ? 0 : firstBonusA;
  return (
    npGetCalc(
      input.npGain,
      getNpCorrectionValue(input.cardType, input.npColor, input.cardIndex + 1),
      cardBuff,
      firstBonus,
      input.dtdr / 100,
      input.npGetBuff,
      fixedIsCritical,
      input.hitCount,
      input.overKillCount
    ) / 100
  );
}

function npGetCalc(
  npRate: number,
  cardNpCorr: number,
  cardBuff: number,
  fb: number,
  dtdr: number,
  npGetBuff: number,
  isCr: boolean,
  hit: number,
  ovk: number
) {
  const fixedOvk = ovk > hit ? hit : ovk;
  let result = npRate * (cardNpCorr * (1 + cardBuff) + fb) * dtdr * (1 + npGetBuff) * (isCr ? 2 : 1) * 100;
  //hit数をかける前に小数点第3位切り捨て
  result = Math.floor(result);
  result = Math.floor(result * 1.5) * fixedOvk + result * (hit - fixedOvk);
  return result;
}

function getNpCorrectionValue(type: CardType, npColor: CardColor, nth: number) {
  if (type === 'extra') {
    return 1;
  }
  if (type === 'noblePhantasm') {
    if (npColor === 'arts') {
      return 3;
    }
    if (npColor === 'quick') {
      return 1;
    }
  }
  if (type === 'arts') {
    return 1.5 + nth * 1.5;
  }
  if (type === 'quick') {
    return 0.5 + nth * 0.5;
  }
  return 0;
}
