import { Card } from '../../data/types';
import { calcCardDamage } from '../calc/calcCardDamage';
import { calcCardStars } from '../calc/calcCardStars';
import { getSelectedCardColors } from '../getSelectedCardColors';
import { CardPerformance } from './types';

export interface SuggestCardOrdersForRngIdentificationInput {
  cards: CardPerformance[];
  extraCards: (CardPerformance & {
    oneselfCardIds: string[];
  })[];
  targetHp: number;
}

export interface CardOrderForRngIdentification {
  cards: {
    id: string;
    /**
     * カードのダメージ乱数の取りうる位置（1始まり）
     */
    damageRngIndexCandidates: number[];
  }[];
  /**
   * トータルで消費し得る乱数列数
   */
  rngConsumptionCountCandidates: number[];
}

export function suggestCardOrdersForRngIdentification(
  input: SuggestCardOrdersForRngIdentificationInput
): CardOrderForRngIdentification[] {
  // selectableCards から最大 3 枚 順列
  // 発動し得る extra があれば、有無それぞれ
  const cardPermutations: CardPerformance[][] = [];
  for (let i = 0; i < input.cards.length; i++) {
    for (let j = 0; j < input.cards.length; j++) {
      if (j === i) continue;
      for (let k = 0; k < input.cards.length; k++) {
        if (k === i || k === j) continue;
        const extraCard = input.extraCards.find(
          (card) =>
            card.oneselfCardIds.includes(input.cards[i]!.id) &&
            card.oneselfCardIds.includes(input.cards[j]!.id) &&
            card.oneselfCardIds.includes(input.cards[k]!.id)
        );
        cardPermutations.push([input.cards[i]!, input.cards[j]!, input.cards[k]!, ...(extraCard ? [extraCard] : [])]);
      }
    }
  }
  const cardOrders: CardOrderForRngIdentification[] = [];
  for (const cardPermutation of cardPermutations) {
    const selectedColors = getSelectedCardColors(cardPermutation.slice(0, 3).map((c) => c.card) as [Card, Card, Card]);
    // 各カードのスター消費乱数と、オーバーキルで変動するかを調べる
    const starRngConsumptions: {
      base: number;
      increaseOnOverkill: boolean;
    }[] = [];
    for (const [cardIndex, cardInput] of cardPermutation.entries()) {
      const result = calcCardStars({
        selectedColors,
        nth: cardIndex + 1,
        card: cardInput.card,
        isCritical: cardInput.isCritical,
        overKillCount: 1,
        cardBuff: cardInput.buffs.card,
        cardIfCriticalBuff: cardInput.buffs.cardIfCritical,
        starRate: cardInput.starRate,
        dsr: cardInput.dsr,
        starGetBuff: cardInput.buffs.starGet,
        hitCount: 1
      });
      if (result.noOverkillRate >= 20001) {
        starRngConsumptions.push({
          base: 3,
          increaseOnOverkill: false
        });
      } else if (result.noOverkillRate >= 10001) {
        starRngConsumptions.push({
          base: 2,
          increaseOnOverkill: result.overKillRate >= 20001
        });
      } else if (result.noOverkillRate >= 1) {
        starRngConsumptions.push({
          base: 1,
          increaseOnOverkill: result.overKillRate >= 10001
        });
      } else {
        starRngConsumptions.push({
          base: 0,
          increaseOnOverkill: result.overKillRate >= 1
        });
      }
    }
    // 各カードのダメージと、ヒット毎のダメージを計算する
    const cardDamages: {
      base: number;
      const: number;
      min: number;
      max: number;
      hits: {
        min: number;
        max: number;
      }[];
    }[] = [];
    for (const [cardIndex, cardInput] of cardPermutation.entries()) {
      const damageResult = calcCardDamage({
        selectedColors,
        nth: cardIndex + 1,
        card: cardInput.card,
        isCritical: cardInput.isCritical,
        npValue: cardInput.npValue,
        atk: cardInput.atk,
        className: cardInput.className,
        classAffinity: cardInput.classAffinity,
        attributeAffinity: cardInput.attributeAffinity,
        buffs: {
          atk: cardInput.buffs.atk,
          card: cardInput.buffs.card,
          cardPower: cardInput.buffs.cardPower,
          cardIfCritical: cardInput.buffs.cardIfCritical,
          noblePhantasm: cardInput.buffs.noblePhantasm,
          critical: cardInput.buffs.critical,
          sp: cardInput.buffs.sp,
          damageSpecial: cardInput.buffs.damageSpecial,
          specialDef: cardInput.buffs.specialDef,
          npValueUp: cardInput.buffs.npValueUp,
          npSuperEffectiveCorrection: cardInput.buffs.npSuperEffectiveCorrection,
          damagePlus: cardInput.buffs.damagePlus
        }
      });
      const { damageMin, damageMax } = damageResult;
      // 最終ヒット以外:  hit_i    = floor( cardDamage × hitPercent_i / 100 )
      // 最終ヒット    :  hit_last = cardDamage − Σ(それ以前のヒット)
      const hitDamages: { min: number; max: number }[] = [];
      for (const [hitIndex, hitPercent] of cardInput.hitDistribution.entries()) {
        if (hitIndex === cardInput.hitDistribution.length - 1) {
          break;
        }
        hitDamages.push({
          min: Math.floor((damageMin * hitPercent) / 100),
          max: Math.floor((damageMax * hitPercent) / 100)
        });
      }
      const previousHits: { min: number; max: number } = hitDamages.reduce(
        (sum, hit) => ({
          min: sum.min + hit.min,
          max: sum.max + hit.max
        }),
        { min: 0, max: 0 }
      );
      hitDamages.push({
        min: damageMin - previousHits.min,
        max: damageMax - previousHits.max
      });
      cardDamages.push({
        base: damageResult.rawBaseDamage,
        const: damageResult.rawConstantDamage,
        min: damageMin,
        max: damageMax,
        hits: hitDamages
      });
    }
    // 各ヒットでオーバーキル判定（確定発生・乱数発生・なし）を行う
    let maxDamageRestTargetHp = input.targetHp; // 最大ダメージを引き続けた場合の残りHP
    let minDamageRestTargetHp = input.targetHp; // 最小ダメージを引き続けた場合の残りHP
    let maxDamageHiddenAccumulatedDamage = 0; // 最大ダメージを引き続けた場合の偽オバキルの累積ダメージ
    let minDamageHiddenAccumulatedDamage = 0; // 最小ダメージを引き続けた場合の偽オバキルの累積ダメージ
    const overkillJudgements: ('guaranteed' | 'random' | 'none')[][] = [];
    for (const [cardIndex, cardInput] of cardPermutation.entries()) {
      const cardDamage = cardDamages[cardIndex]!;
      if (cardInput.card.category === 'noblePhantasm') {
        // 宝具の時、累積ダメージをリセットする
        maxDamageHiddenAccumulatedDamage = 0;
        minDamageHiddenAccumulatedDamage = 0;
      }
      const perHitJudgements: ('guaranteed' | 'random' | 'none')[] = [];
      for (const hitDamage of cardDamage.hits) {
        maxDamageRestTargetHp -= hitDamage.max;
        minDamageRestTargetHp -= hitDamage.min;
        if (maxDamageRestTargetHp - maxDamageHiddenAccumulatedDamage <= 0) {
          if (minDamageRestTargetHp - minDamageHiddenAccumulatedDamage <= 0) {
            perHitJudgements.push('guaranteed');
          } else {
            perHitJudgements.push('random');
          }
        } else {
          perHitJudgements.push('none');
        }
      }
      maxDamageHiddenAccumulatedDamage += cardDamage.max;
      minDamageHiddenAccumulatedDamage += cardDamage.min;
      overkillJudgements.push(perHitJudgements);
    }
    let rngConsumptionCountCandidates: number[] = [0];
    const cards: CardOrderForRngIdentification['cards'] = [];
    for (const [cardIndex, cardInput] of cardPermutation.entries()) {
      const damageRngIndexCandidates: number[] = [];
      let rngIndex = 0;
      if (cardInput.card.category === 'normal') {
        // クリティカル判定
        rngIndex += 1;
      }
      if (cardInput.card.category === 'noblePhantasm') {
        // 謎判定1
        rngIndex += 1;
      }
      // ダメージ前効果判定
      rngIndex += cardInput.randCounts.beforeDamage;
      if (cardInput.card.category === 'noblePhantasm') {
        // 謎判定2
        rngIndex += 1;
      }
      // ダメージ判定
      if (cardInput.hitDistribution.length > 0) {
        rngIndex += 1;
        for (const rngConsumptionCountCandidate of rngConsumptionCountCandidates) {
          damageRngIndexCandidates.push(rngConsumptionCountCandidate + rngIndex);
        }
      }
      // カード単位の記録はここで確定
      cards.push({
        id: cardInput.id,
        damageRngIndexCandidates: damageRngIndexCandidates
      });
      // 星判定
      const starRngConsumption = starRngConsumptions[cardIndex]!;
      let rngIndexCandidates = [rngIndex];
      if (!starRngConsumption.increaseOnOverkill) {
        rngIndexCandidates[0]! += starRngConsumption.base * cardInput.hitDistribution.length;
      } else {
        for (const judgement of overkillJudgements[cardIndex]!) {
          if (judgement === 'guaranteed') {
            rngIndexCandidates = rngIndexCandidates.map((position) => position + starRngConsumption.base + 1);
          }
          if (judgement === 'none') {
            rngIndexCandidates = rngIndexCandidates.map((position) => position + starRngConsumption.base);
          }
          if (judgement === 'random') {
            rngIndexCandidates = [
              ...rngIndexCandidates.map((position) => position + starRngConsumption.base),
              ...rngIndexCandidates.map((position) => position + starRngConsumption.base + 1)
            ];
          }
        }
      }
      rngConsumptionCountCandidates = rngConsumptionCountCandidates.flatMap((consumption) =>
        // ダメージ後効果判定
        rngIndexCandidates.map((rngIndex) => consumption + rngIndex + cardInput.randCounts.afterDamage)
      );
    }
    cardOrders.push({
      cards: cards,
      rngConsumptionCountCandidates: rngConsumptionCountCandidates
    });
  }
  return cardOrders;
}
