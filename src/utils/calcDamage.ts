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
  damageMeds: [number, number, number, number];
  damageMins: [number, number, number, number];
  damageMaxes: [number, number, number, number];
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
    npSuperEffectiveCorrection: [{ ...initialBuff, amount: 1000 }],
    spDef: [{ ...initialBuff }],
    damagePlus: [{ ...initialBuff }],
    npValueUp: [{ ...initialBuff }],
    cardCriticalBuff: [{ ...initialBuff }],
    damageSpecialBuff: [{ ...initialBuff }]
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
      spBuffs: [0, 0, 0, 0],
      damageMeds: [0, 0, 0, 0],
      damageMins: [0, 0, 0, 0],
      damageMaxes: [0, 0, 0, 0]
    };
    const calcRandomDamages: [
      (randomModifier: number) => number,
      (randomModifier: number) => number,
      (randomModifier: number) => number,
      (randomModifier: number) => number
    ] = [() => 0, () => 0, () => 0, () => 0];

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

      //各種バフ計算
      const atkBuff = consumeBuff(simulatedBuffs, 'atkBuff');
      const cardBuff = consumeBuff(simulatedBuffs, `${cardColor}Buff`);
      const cardPowerBuff = consumeBuff(simulatedBuffs, `${cardColor}PowerBuff`);
      const cardCriticalBuff = fixedIsCritical ? consumeBuff(simulatedBuffs, 'cardCriticalBuff') : 0;
      const damagePlus = consumeBuff(simulatedBuffs, 'damagePlus');
      const totalCardBuff = cardBuff + cardPowerBuff + cardCriticalBuff;
      const spBuff = consumeBuff(simulatedBuffs, 'spBuff');
      const damageSpecialBuff = consumeBuff(simulatedBuffs, 'damageSpecialBuff');
      const spDef = consumeBuff(simulatedBuffs, 'spDef');
      const npGetBuff = consumeBuff(simulatedBuffs, 'npGetBuff');
      const starGetBuff = consumeBuff(simulatedBuffs, 'starGetBuff');
      const npValueUp = cardType === 'noblePhantasm' ? consumeBuff(simulatedBuffs, 'npValueUp') : 0;
      const npSuperEffectiveCorrection =
        cardType === 'noblePhantasm' ? consumeBuff(simulatedBuffs, 'npSuperEffectiveCorrection') : 1;
      const npOrCrBuff =
        cardType === 'noblePhantasm'
          ? consumeBuff(simulatedBuffs, 'noblePhantasmBuff')
          : fixedIsCritical && cardColor !== 'extra'
            ? consumeBuff(simulatedBuffs, 'criticalBuff') + consumeBuff(simulatedBuffs, `${cardColor}CriticalBuff`)
            : 0;

      if (damageJudgement !== 'noDamage') {
        const cardDamage = calcCardDamage({
          selectedColors: selectedCardColors,
          nth: cardIndex + 1,
          card,
          isCritical: fixedIsCritical,
          npValue: npValue * 10,
          atk: atk + footprint,
          className: servantClass,
          classAffinity: turnInput.params.classAffinity,
          attributeAffinity: turnInput.params.attributeAffinity,
          buffs: {
            atk: atkBuff,
            card: cardBuff,
            cardPower: cardPowerBuff,
            cardIfCritical: cardCriticalBuff,
            critical: npOrCrBuff,
            noblePhantasm: npOrCrBuff,
            sp: spBuff,
            damageSpecial: damageSpecialBuff,
            specialDef: spDef,
            npValueUp,
            npSuperEffectiveCorrection,
            damagePlus
          }
        });
        turnResult.baseDamages[cardIndex] = cardDamage.rawBaseDamage;
        turnResult.constantDamages[cardIndex] = cardDamage.rawConstantDamage;
        turnResult.damageMeds[cardIndex] = cardDamage.damageMed;
        turnResult.damageMins[cardIndex] = cardDamage.damageMin;
        turnResult.damageMaxes[cardIndex] = cardDamage.damageMax;
        calcRandomDamages[cardIndex] = cardDamage.calcRandomDamage;
      }
      turnResult.nps[cardIndex] =
        calcCardNp({
          selectedColors: selectedCardColors,
          nth: cardIndex + 1,
          card,
          isCritical: fixedIsCritical,
          overKillCount: cardInput.params.overKillCount,
          npColor,
          cardBuff,
          cardIfCriticalBuff: cardCriticalBuff,
          npGain: npGain * 100,
          dtdr: turnInput.params.dtdr * 10,
          npGetBuff,
          hitCount
        }) / 100;
      const { min, max, noOverkillRate, overKillRate } = calcCardStars({
        overKillCount: cardInput.params.overKillCount,
        selectedColors: selectedCardColors,
        nth: cardIndex + 1,
        card,
        isCritical: fixedIsCritical,
        cardBuff,
        cardIfCriticalBuff: cardCriticalBuff,
        starRate: starRate * 10,
        dsr: turnInput.params.dsr * 10,
        starGetBuff,
        hitCount
      });
      turnResult.minStars[cardIndex] = min;
      turnResult.maxStars[cardIndex] = max;
      turnResult.minStarRates[cardIndex] = noOverkillRate / 100;
      turnResult.maxStarRates[cardIndex] = overKillRate / 100;

      turnResult.atkBuffs[cardIndex] = atkBuff / 10;
      turnResult.cardBuffs[cardIndex] = totalCardBuff / 10;
      turnResult.npOrCrBuffs[cardIndex] = npOrCrBuff / 10;
      turnResult.spBuffs[cardIndex] = spBuff / 10;
    }

    turnResult.passRate = calcPassRate(
      calcRandomDamages[0],
      calcRandomDamages[1],
      calcRandomDamages[2],
      calcRandomDamages[3],
      turnInput.params.targetDamage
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
    return {
      ...turnResult,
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
    const fixedAmount =
      type === 'damagePlus' ? amount : type === 'npSuperEffectiveCorrection' ? (amount - 100) * 10 : amount * 10;
    if (turn === -1 && count === -1) {
      simulatedBuffs[type][0]!.amount += fixedAmount;
    } else {
      simulatedBuffs[type].push({
        amount: fixedAmount,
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
