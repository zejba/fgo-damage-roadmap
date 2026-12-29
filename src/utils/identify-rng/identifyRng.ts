import { Card } from '../../data/types';
import { calcCardDamage } from '../calc/calcCardDamage';
import { calcCardStars } from '../calc/calcCardStars';
import { f32 } from '../calc/float32bit';
import { getSelectedCardColors } from '../getSelectedCardColors';
import { CardPerformance } from './types';

interface IdentifyRngInput {
  /** 実際に試したカード順序。extraがある場合は4枚目 */
  cards: (CardPerformance & {
    actualDamage?: number;
  })[];
  targetHp: number;
}

export interface IdentifiedDamageRng {
  cardId: string;
  /** 1始まりの乱数位置 */
  rngIndex: number;
  /** 実測ダメージと一致する乱数値候補 */
  rngValueCandidates: number[];
  approximateRngValue: number;
}

interface IdentifyRngResult {
  cardOrder: string[];
  identifiedRngs: IdentifiedDamageRng[];
  rngConsumptionCount: number;
}

export function identifyRng(input: IdentifyRngInput): IdentifyRngResult {
  const selectedColors = getSelectedCardColors(input.cards.slice(0, 3).map((c) => c.card) as [Card, Card, Card]);

  // 各カードの星判定に関する乱数消費情報
  const starRngConsumptions = input.cards.map((cardInput, cardIndex) => {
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
      return {
        base: 3,
        increaseOnOverkill: false
      };
    }

    if (result.noOverkillRate >= 10001) {
      return {
        base: 2,
        increaseOnOverkill: result.overKillRate >= 20001
      };
    }

    if (result.noOverkillRate >= 1) {
      return {
        base: 1,
        increaseOnOverkill: result.overKillRate >= 10001
      };
    }

    return {
      base: 0,
      increaseOnOverkill: result.overKillRate >= 1
    };
  });

  // 実測ダメージから各ヒットのダメージを復元し、
  // オーバーキル判定を行う
  let restTargetHp = input.targetHp;
  let hiddenAccumulatedDamage = 0;

  const overkillJudgements: ('guaranteed' | 'none')[][] = [];

  for (const cardInput of input.cards) {
    const actualDamage = cardInput.actualDamage ?? 0;

    if (cardInput.card.category === 'noblePhantasm') {
      hiddenAccumulatedDamage = 0;
    }

    const hitDamages: number[] = [];

    let previousHitsDamage = 0;

    for (const [hitIndex, hitPercent] of cardInput.hitDistribution.entries()) {
      const hitDamage =
        hitIndex === cardInput.hitDistribution.length - 1
          ? actualDamage - previousHitsDamage
          : Math.floor((actualDamage * hitPercent) / 100);

      hitDamages.push(hitDamage);
      previousHitsDamage += hitDamage;
    }

    const perHitJudgements: ('guaranteed' | 'none')[] = [];

    for (const hitDamage of hitDamages) {
      restTargetHp -= hitDamage;
      if (restTargetHp - hiddenAccumulatedDamage <= 0) {
        perHitJudgements.push('guaranteed');
      } else {
        perHitJudgements.push('none');
      }
    }

    hiddenAccumulatedDamage += actualDamage;

    overkillJudgements.push(perHitJudgements);
  }

  // 各カードのダメージ乱数位置と乱数値を特定
  const identifiedRngs: IdentifiedDamageRng[] = [];

  let totalRngConsumption = 0;

  for (const [cardIndex, cardInput] of input.cards.entries()) {
    let rngIndex = 0;

    // クリティカル判定
    if (cardInput.card.category === 'normal') {
      rngIndex += 1;
    }

    if (cardInput.card.category === 'noblePhantasm') {
      // 宝具固有判定1
      rngIndex += 1;
    }

    // ダメージ前効果判定
    rngIndex += cardInput.randCounts.beforeDamage;

    if (cardInput.card.category === 'noblePhantasm') {
      // 宝具固有判定2
      rngIndex += 1;
    }

    // ダメージ判定
    rngIndex += 1;

    // 累積消費数を加えて、ダメージ乱数位置を確定
    const damageRngIndex = totalRngConsumption + rngIndex;

    // ダメージ計算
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

    // 実測ダメージから乱数値を逆算
    const damages: { randomModifier: number; damage: number }[] = [];
    if (cardInput.actualDamage !== undefined && damageResult.rawBaseDamage !== 0) {
      for (let randomModifier = 900; randomModifier < 1100; randomModifier++) {
        const dmg = damageResult.calcRandomDamage(f32(randomModifier / 1000));
        damages.push({ randomModifier, damage: dmg });
      }
      const matchedRngValues = damages
        .filter(({ damage }) => damage === cardInput.actualDamage)
        .map(({ randomModifier }) => randomModifier / 1000);

      identifiedRngs.push({
        cardId: cardInput.id,
        rngIndex: damageRngIndex,
        rngValueCandidates: matchedRngValues,
        approximateRngValue: (cardInput.actualDamage - damageResult.rawConstantDamage) / damageResult.rawBaseDamage
      });
    }

    // 星判定による乱数消費数
    const starRngConsumption = starRngConsumptions[cardIndex]!;

    if (!starRngConsumption.increaseOnOverkill) {
      totalRngConsumption += starRngConsumption.base * cardInput.hitDistribution.length;
    } else {
      const overKillHitCounts = overkillJudgements[cardIndex]!.filter((judgement) => judgement === 'guaranteed').length;
      totalRngConsumption += starRngConsumption.base * cardInput.hitDistribution.length + overKillHitCounts;
    }

    // ダメージ後効果判定
    totalRngConsumption += cardInput.randCounts.afterDamage;

    // このカードのダメージ前までの消費数も加算
    totalRngConsumption += rngIndex;
  }

  return {
    cardOrder: input.cards.map((card) => card.id),
    identifiedRngs,
    rngConsumptionCount: totalRngConsumption
  };
}
