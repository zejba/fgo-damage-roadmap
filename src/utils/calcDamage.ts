import type {
  Buff,
  BuffType,
  Card,
  CardColor,
  CardType,
  DamageJudgement,
  ServantAttribute,
  ServantClass,
  TurnFormValue
} from '../data/types';
import { calcCardDamage } from './calc/calcCardDamage';
import { calcCardNp } from './calc/calcCardNp';
import { calcCardStars } from './calc/calcCardStars';
import { calcPassRate } from './calc/calcPassRate';
import { getClassAtkCorrectionValue } from './getClassAtkCorrectionValue';

interface BuffForCalc {
  type: BuffType;
  amount: number;
  turn: number;
  count: number;
}

interface CardForCalc {
  params: {
    type: CardType;
    isCritical: boolean;
    damageJudgement: DamageJudgement;
    overKillCount: number;
  };
  buffs: BuffForCalc[];
}

interface TurnForCalc {
  params: {
    classAffinity: number;
    attributeAffinity: number;
    targetDamage: number;
    dtdr: number;
    dsr: number;
  };
  buffs: BuffForCalc[];
  card1: CardForCalc;
  card2: CardForCalc;
  card3: CardForCalc;
  card4: CardForCalc;
}

export interface DamageCalculatorInputValue {
  servantClass: ServantClass;
  servantAttribute: ServantAttribute;
  atk: number;
  npColor: CardColor;
  npValue: number;
  footprintB: number;
  footprintA: number;
  footprintQ: number;
  npGain: number;
  starRate: number;
  hitCountN: number;
  hitCountB: number;
  hitCountA: number;
  hitCountQ: number;
  hitCountEX: number;
  startingBuffs: BuffForCalc[];
  turns: TurnForCalc[];
}

interface BuffValue {
  amount: number;
  turn: number | 'NO_LIMIT';
  count: number | 'NO_LIMIT';
}

export function convertBuffForCalc(buff: Buff): BuffForCalc {
  return {
    ...buff,
    amount: buff.amount ?? 0,
    turn: buff.turn ?? 0,
    count: buff.count ?? 0
  };
}

export function convertTurnForCalc(turn: TurnFormValue): TurnForCalc {
  return {
    params: {
      ...turn.params,
      targetDamage: turn.params.targetDamage ?? 0,
      dtdr: turn.params.dtdr ?? 0,
      dsr: turn.params.dsr ?? 0
    },
    buffs: turn.buffs.map(convertBuffForCalc),
    card1: {
      params: {
        ...turn.card1.params,
        overKillCount: turn.card1.params.overKillCount ?? 0
      },
      buffs: turn.card1.buffs.map(convertBuffForCalc)
    },
    card2: {
      params: {
        ...turn.card2.params,
        overKillCount: turn.card2.params.overKillCount ?? 0
      },
      buffs: turn.card2.buffs.map(convertBuffForCalc)
    },
    card3: {
      params: {
        ...turn.card3.params,
        overKillCount: turn.card3.params.overKillCount ?? 0
      },
      buffs: turn.card3.buffs.map(convertBuffForCalc)
    },
    card4: {
      params: {
        ...turn.card4.params,
        overKillCount: turn.card4.params.overKillCount ?? 0
      },
      buffs: turn.card4.buffs.map(convertBuffForCalc)
    }
  };
}

function getSelectedCardColors(
  selectedCards: [CardType, CardType, CardType],
  npColor: CardColor
): [CardColor, CardColor, CardColor] {
  return selectedCards.map((selectedCard) => {
    if (selectedCard === 'extra') {
      throw new Error('invalid card type');
    }
    return selectedCard === 'noblePhantasm' ? npColor : selectedCard;
  }) as [CardColor, CardColor, CardColor];
}

export type TurnResult = {
  baseDamages: [number, number, number, number];
  constantDamages: [number, number, number, number];
  nps: [number, number, number, number];
  minStars: [number, number, number, number];
  maxStars: [number, number, number, number];
  minStarRates: [number, number, number, number];
  maxStarRates: [number, number, number, number];
  passRate: number;
  atkBuffs: [number, number, number, number];
  cardBuffs: [number, number, number, number];
  npOrCrBuffs: [number, number, number, number];
  spBuffs: [number, number, number, number];
};

export type ProcessedTurnResult = TurnResult & {
  damage90: [number, number, number, number];
  damage100: [number, number, number, number];
  damage110: [number, number, number, number];
  selectedCards: [CardType, CardType, CardType, 'EX'];
  targetDamage: number;
};

export function calculateDamages(args: DamageCalculatorInputValue): ProcessedTurnResult[] {
  const {
    servantClass,
    atk,
    npColor,
    npValue,
    footprintB,
    footprintA,
    footprintQ,
    npGain,
    starRate,
    hitCountN,
    hitCountB,
    hitCountA,
    hitCountQ,
    hitCountEX,
    startingBuffs: passiveEffects,
    turns
  } = args;

  const footprints = {
    noblePhantasm: 0,
    buster: footprintB,
    arts: footprintA,
    quick: footprintQ,
    extra: 0
  };
  const hitCounts = {
    noblePhantasm: hitCountN,
    buster: hitCountB,
    arts: hitCountA,
    quick: hitCountQ,
    extra: hitCountEX
  };
  const classCorrectionValue = getClassAtkCorrectionValue(servantClass);
  const initialBuff = {
    amount: 0,
    turn: 'NO_LIMIT',
    count: 'NO_LIMIT'
  } as const;
  const simulatedBuffs: Record<BuffType, BuffValue[]> = {
    atkBuff: [{ ...initialBuff }],
    busterBuff: [{ ...initialBuff }],
    busterPowerBuff: [{ ...initialBuff }],
    artsBuff: [{ ...initialBuff }],
    artsPowerBuff: [{ ...initialBuff }],
    quickBuff: [{ ...initialBuff }],
    quickPowerBuff: [{ ...initialBuff }],
    extraBuff: [{ ...initialBuff }],
    extraPowerBuff: [{ ...initialBuff }],
    noblePhantasmBuff: [{ ...initialBuff }],
    criticalBuff: [{ ...initialBuff }],
    busterCriticalBuff: [{ ...initialBuff }],
    artsCriticalBuff: [{ ...initialBuff }],
    quickCriticalBuff: [{ ...initialBuff }],
    spBuff: [{ ...initialBuff }],
    npGetBuff: [{ ...initialBuff }],
    starGetBuff: [{ ...initialBuff }],
    npSuperEffectiveCorrection: [{ ...initialBuff }],
    spDef: [{ ...initialBuff }],
    damagePlus: [{ ...initialBuff }],
    npValueUp: [{ ...initialBuff }],
    cardCriticalBuff: [{ ...initialBuff }]
  };
  pushBuffs(simulatedBuffs, passiveEffects);

  const result: TurnResult[] = [];

  for (const turnInput of turns) {
    const turnResult: TurnResult = {
      baseDamages: [0, 0, 0, 0],
      constantDamages: [0, 0, 0, 0],
      nps: [0, 0, 0, 0],
      minStars: [0, 0, 0, 0],
      maxStars: [0, 0, 0, 0],
      minStarRates: [0, 0, 0, 0],
      maxStarRates: [0, 0, 0, 0],
      passRate: 0,
      atkBuffs: [0, 0, 0, 0],
      cardBuffs: [0, 0, 0, 0],
      npOrCrBuffs: [0, 0, 0, 0],
      spBuffs: [0, 0, 0, 0]
    };

    pushBuffs(simulatedBuffs, turnInput.buffs);

    const selectedCards: [CardType, CardType, CardType] = [
      turnInput.card1.params.type,
      turnInput.card2.params.type,
      turnInput.card3.params.type
    ];

    const selectedCardColors = getSelectedCardColors(selectedCards, npColor);

    for (const [cardIndex, cardInput] of [
      turnInput.card1,
      turnInput.card2,
      turnInput.card3,
      turnInput.card4
    ].entries()) {
      const card: Card =
        cardInput.params.type === 'noblePhantasm'
          ? { category: 'noblePhantasm', color: npColor }
          : cardInput.params.type === 'extra'
            ? { category: 'extra', color: 'extra' }
            : { category: 'normal', color: cardInput.params.type };
      pushBuffs(simulatedBuffs, cardInput.buffs);
      const { damageJudgement, isCritical, type: cardType } = cardInput.params;
      if (damageJudgement === 'nothing') {
        continue;
      }
      const fixedIsCritical = card.category === 'normal' && isCritical;

      const cardColor = cardType === 'noblePhantasm' ? npColor : cardType;
      const hitCount = hitCounts[cardType];
      const footprint = footprints[cardType];
      const correctedAtk = (atk + footprint) * classCorrectionValue;

      //各種バフ計算
      const atkBuff = Math.max(consumeBuff(simulatedBuffs, 'atkBuff') / 100, -1);
      const cardBuff = consumeBuff(simulatedBuffs, `${cardColor}Buff`) / 100;
      const cardPowerBuff = consumeBuff(simulatedBuffs, `${cardColor}PowerBuff`) / 100;
      const cardCriticalBuff = fixedIsCritical ? consumeBuff(simulatedBuffs, 'cardCriticalBuff') / 100 : 0;
      const damagePlus = consumeBuff(simulatedBuffs, 'damagePlus');
      const totalCardBuff = Math.max(cardBuff + cardPowerBuff + cardCriticalBuff, -1);
      const spBuff = Math.max(consumeBuff(simulatedBuffs, 'spBuff') / 100, -1);
      const spDef = Math.min(consumeBuff(simulatedBuffs, 'spDef') / 100, 1);
      const npGetBuff = Math.max(consumeBuff(simulatedBuffs, 'npGetBuff') / 100, -1);
      const starGetBuff = consumeBuff(simulatedBuffs, 'starGetBuff') / 100;
      const npValueUp = cardType === 'noblePhantasm' ? consumeBuff(simulatedBuffs, 'npValueUp') : 0;
      const npSuperEffectiveCorrection =
        cardType === 'noblePhantasm' ? consumeBuff(simulatedBuffs, 'npSuperEffectiveCorrection') : 0;
      const npOrCrBuff =
        cardType === 'noblePhantasm'
          ? Math.max(consumeBuff(simulatedBuffs, 'noblePhantasmBuff') / 100, -1)
          : fixedIsCritical && cardColor !== 'extra'
            ? Math.max(
                (consumeBuff(simulatedBuffs, 'criticalBuff') +
                  consumeBuff(simulatedBuffs, `${cardColor}CriticalBuff`)) /
                  100,
                -1
              )
            : 0;

      if (damageJudgement !== 'noDamage') {
        const cardDamage = calcCardDamage({
          selectedColors: selectedCardColors,
          cardIndex,
          card,
          isCritical: fixedIsCritical,
          npValue,
          correctedAtk,
          classAffinity: turnInput.params.classAffinity,
          attributeAffinity: turnInput.params.attributeAffinity,
          buffs: {
            atk: atkBuff,
            card: cardBuff,
            cardPower: cardPowerBuff,
            cardIfCritical: cardCriticalBuff,
            critical: npOrCrBuff,
            noblePhantasm: npOrCrBuff,
            special: spBuff,
            specialDef: spDef,
            npValueUp,
            npSuperEffectiveCorrection,
            damagePlus
          }
        });
        turnResult.baseDamages[cardIndex] = cardDamage.baseDamage;
        turnResult.constantDamages[cardIndex] = cardDamage.constantDamage;
      }
      turnResult.nps[cardIndex] = calcCardNp({
        selectedColors: selectedCardColors,
        cardIndex,
        cardType: cardInput.params.type,
        isCritical: fixedIsCritical,
        overKillCount: cardInput.params.overKillCount,
        npColor,
        cardBuff,
        cardCriticalBuff,
        npGain,
        dtdr: turnInput.params.dtdr,
        npGetBuff,
        hitCount
      });
      const { min, max, noOverkillRate, overKillRate } = calcCardStars({
        overKillCount: cardInput.params.overKillCount,
        selectedColors: selectedCardColors,
        cardIndex,
        card,
        isCritical: fixedIsCritical,
        cardBuff,
        cardIfCriticalBuff: cardCriticalBuff,
        starRate,
        dsr: turnInput.params.dsr,
        starGetBuff,
        hitCount
      });
      turnResult.minStars[cardIndex] = min;
      turnResult.maxStars[cardIndex] = max;
      turnResult.minStarRates[cardIndex] = noOverkillRate;
      turnResult.maxStarRates[cardIndex] = overKillRate;

      turnResult.atkBuffs[cardIndex] = Math.round(10000 * atkBuff) / 100;
      turnResult.cardBuffs[cardIndex] = Math.round(10000 * totalCardBuff) / 100;
      turnResult.npOrCrBuffs[cardIndex] = Math.round(10000 * npOrCrBuff) / 100;
      turnResult.spBuffs[cardIndex] = Math.round(10000 * spBuff) / 100;
    }

    turnResult.passRate = calcPassRate(
      turnResult.baseDamages[0],
      turnResult.baseDamages[1],
      turnResult.baseDamages[2],
      turnResult.baseDamages[3],
      turnInput.params.targetDamage -
        (turnResult.constantDamages[0] +
          turnResult.constantDamages[1] +
          turnResult.constantDamages[2] +
          turnResult.constantDamages[3])
    );

    result.push(turnResult);

    // ターン経過処理
    for (const [key, simulatedBuffArray] of Object.entries(simulatedBuffs)) {
      for (const simulatedBuff of simulatedBuffArray) {
        if (simulatedBuff.turn !== 'NO_LIMIT') {
          simulatedBuff.turn -= 1;
        }
      }
      simulatedBuffs[key as BuffType] = simulatedBuffArray.filter(
        (simulatedBuff) => simulatedBuff.turn === 'NO_LIMIT' || simulatedBuff.turn > 0
      );
    }
  }

  // 表用のデータに加工
  const processedResult = result.map((turnResult, turnIndex) => {
    const damage90 = turnResult.baseDamages.map((baseDamage, index) =>
      Math.max(0, Math.floor(baseDamage * 0.9 + turnResult.constantDamages[index]!))
    ) as [number, number, number, number];
    const damage100 = turnResult.baseDamages.map((baseDamage, index) =>
      Math.max(0, Math.floor(baseDamage * 1 + turnResult.constantDamages[index]!))
    ) as [number, number, number, number];
    const damage110 = turnResult.baseDamages.map((baseDamage, index) =>
      Math.max(0, Math.floor(baseDamage * 1.099 + turnResult.constantDamages[index]!))
    ) as [number, number, number, number];
    return {
      ...turnResult,
      damage90,
      damage100,
      damage110,
      baseDamages: turnResult.baseDamages,
      constantDamages: turnResult.constantDamages,
      nps: turnResult.nps,
      minStars: turnResult.minStars,
      maxStars: turnResult.maxStars,
      selectedCards: [
        turns[turnIndex]!.card1.params.type,
        turns[turnIndex]!.card2.params.type,
        turns[turnIndex]!.card3.params.type,
        'EX'
      ] as [CardType, CardType, CardType, 'EX'],
      targetDamage: turns[turnIndex]!.params.targetDamage
    };
  });
  return processedResult;
}

// バフ追加
function pushBuffs(simulatedBuffs: Record<BuffType, BuffValue[]>, newBuffs: BuffForCalc[]) {
  for (const buff of newBuffs) {
    const { type, amount, turn, count } = buff;
    if (turn === -1 && count === -1) {
      simulatedBuffs[type][0]!.amount += amount;
    } else {
      simulatedBuffs[type].push({
        amount,
        turn: turn === -1 ? 'NO_LIMIT' : turn,
        count: count === -1 ? 'NO_LIMIT' : count
      });
    }
  }
}

//バフ処理
function consumeBuff(simulatedBuffs: Record<BuffType, BuffValue[]>, skillType: BuffType) {
  let ret = 0;
  for (const simulatedBuff of simulatedBuffs[skillType]) {
    ret += simulatedBuff.amount;
    //回数制バフの回数を減らす
    if (simulatedBuff.count !== 'NO_LIMIT') {
      simulatedBuff.count -= 1;
    }
  }
  //回数が切れたバフを消す
  simulatedBuffs[skillType] = simulatedBuffs[skillType].filter(
    (simulatedBuff) => simulatedBuff.count === 'NO_LIMIT' || simulatedBuff.count > 0
  );
  return ret;
}
