import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { CardColor, CardType } from '../data/types';
import { calculateDamages, convertBuffForCalc, convertTurnForCalc } from './calcDamage';
import { calcCardDamage } from './calc/calcCardDamage';
import { calcCardNp } from './calc/calcCardNp';
import { calcCardStars } from './calc/calcCardStars';
import { calcPassRate } from './calc/calcPassRate';

const colors = ['buster', 'arts', 'quick'] as [CardColor, CardColor, CardColor];
type CalcBuff = ReturnType<typeof convertBuffForCalc>;

describe('calc functions', () => {
  it('calculates normal card damage including the mighty chain bonus', () => {
    expect(
      calcCardDamage({
        selectedColors: colors,
        nth: 1,
        card: { color: 'buster', category: 'normal' },
        isCritical: false,
        npValue: 1000,
        atk: 1000,
        className: 'saber',
        classAffinity: 1,
        attributeAffinity: 1,
        buffs: {
          atk: 0,
          card: 0,
          cardPower: 0,
          cardIfCritical: 0,
          noblePhantasm: 0,
          critical: 0,
          sp: 0,
          damageSpecial: 0,
          specialDef: 0,
          npValueUp: 0,
          npSuperEffectiveCorrection: 0,
          damagePlus: 0
        }
      })
    ).toEqual({ rawBaseDamage: 460, rawConstantDamage: 0, damageMed: 460, damageMax: 505, damageMin: 414 });
  });

  it('calculates NP damage and buster-chain constant damage', () => {
    const buffs = {
      atk: 0,
      card: 0,
      cardPower: 0,
      cardIfCritical: 0,
      noblePhantasm: 0,
      critical: 0,
      sp: 0,
      damageSpecial: 0,
      specialDef: 0,
      npValueUp: 0,
      npSuperEffectiveCorrection: 0,
      damagePlus: 0
    };
    const damage = calcCardDamage({
      selectedColors: ['buster', 'buster', 'buster'],
      nth: 2,
      card: { color: 'buster', category: 'normal' },
      isCritical: false,
      npValue: 1000,
      atk: 1000,
      className: 'saber',
      classAffinity: 1,
      attributeAffinity: 1,
      buffs
    });
    expect(damage.rawBaseDamage).toBe(529);
    expect(damage.rawConstantDamage).toBe(200);
    expect(
      calcCardDamage({
        selectedColors: colors,
        nth: 1,
        card: { color: 'arts', category: 'noblePhantasm' },
        isCritical: true,
        npValue: 3000,
        atk: 1000,
        className: 'saber',
        classAffinity: 1,
        attributeAffinity: 1,
        buffs: { ...buffs, npSuperEffectiveCorrection: 1500 }
      }).rawBaseDamage
    ).toBe(1035);
  });

  it('calculates NP gain with first Arts bonus and overkill', () => {
    expect(
      calcCardNp({
        selectedColors: colors,
        nth: 1,
        card: { color: 'arts', category: 'normal' },
        isCritical: true,
        overKillCount: 2,
        npColor: 'arts',
        cardBuff: 0,
        cardIfCriticalBuff: 0,
        npGain: 100,
        dtdr: 1000,
        npGetBuff: 0,
        hitCount: 2
      })
    ).toBe(2400);
  });

  it('calculates star range and rates with partial overkill', () => {
    expect(
      calcCardStars({
        selectedColors: colors,
        nth: 1,
        card: { color: 'quick', category: 'normal' },
        isCritical: false,
        overKillCount: 1,
        cardBuff: 0,
        cardIfCriticalBuff: 0,
        starRate: 100,
        dsr: 0,
        starGetBuff: 0,
        hitCount: 2
      })
    ).toEqual({ min: 2, max: 4, noOverkillRate: 11000, overKillRate: 14000 });
  });

  it('returns the pass-rate boundary values without simulating combinations', () => {
    expect(calcPassRate(100, 100, 100, 100, 440)).toBe(0);
    expect(calcPassRate(100, 100, 100, 100, 360)).toBe(100);
    expect(calcPassRate(0, 0, 0, 0, 0)).toBe(100);
    expect(calcPassRate(100, 100, 100, 100, 1000)).toBe(0);
  });

  it('handles EX chains, damage-plus, and critical-only buffs', () => {
    const extra = calcCardDamage({
      selectedColors: ['buster', 'buster', 'buster'],
      nth: 4,
      card: { color: 'extra', category: 'extra' },
      isCritical: true,
      npValue: 1000,
      atk: 1000,
      className: 'saber',
      classAffinity: 1,
      attributeAffinity: 1,
      buffs: {
        atk: 0,
        card: 1000,
        cardPower: 0,
        cardIfCritical: 1000,
        noblePhantasm: 0,
        critical: 0,
        sp: 0,
        damageSpecial: 0,
        specialDef: 0,
        npValueUp: 0,
        npSuperEffectiveCorrection: 0,
        damagePlus: 25
      }
    });
    expect(extra.rawBaseDamage).toBe(2012.5);
    expect(extra.rawConstantDamage).toBe(25);

    const critical = calcCardDamage({
      selectedColors: colors,
      nth: 2,
      card: { color: 'arts', category: 'normal' },
      isCritical: true,
      npValue: 1,
      atk: 1000,
      className: 'saber',
      classAffinity: 1,
      attributeAffinity: 1,
      buffs: {
        atk: 0,
        card: 1000,
        cardPower: 0,
        cardIfCritical: 0,
        noblePhantasm: 0,
        critical: 500,
        sp: 0,
        damageSpecial: 0,
        specialDef: 0,
        npValueUp: 0,
        npSuperEffectiveCorrection: 0,
        damagePlus: 0
      }
    });
    expect(critical.rawBaseDamage).toBe(2001);
  });

  it('clamps defensive and attack buffs and applies NP correction', () => {
    const result = calcCardDamage({
      selectedColors: colors,
      nth: 1,
      card: { color: 'quick', category: 'noblePhantasm' },
      isCritical: true,
      npValue: 2000,
      atk: 1000,
      className: 'saber',
      classAffinity: 1.1,
      attributeAffinity: 0.9,
      buffs: {
        atk: -1500,
        card: 1,
        cardPower: 0,
        cardIfCritical: 0,
        noblePhantasm: 250,
        critical: 0,
        sp: 500,
        damageSpecial: 0,
        specialDef: 1,
        npValueUp: 500,
        npSuperEffectiveCorrection: 1500,
        damagePlus: 0
      }
    });
    expect(result.rawBaseDamage).toBeCloseTo(0);
  });
});

const card = (type: CardType, damageJudgement: 'default' | 'noDamage' | 'nothing' = 'default') => ({
  params: { type, isCritical: false, damageJudgement, overKillCount: 0 },
  buffs: []
});

describe('calculateDamages', () => {
  it('keeps the complete result stable for a basic B-A-Q-EX turn', () => {
    const result = calculateDamages({
      servantClass: 'saber',
      servantAttribute: 'human',
      atk: 1000,
      npColor: 'arts',
      npValue: 1,
      footprintB: 0,
      footprintA: 0,
      footprintQ: 0,
      npGain: 10,
      starRate: 10,
      hitCountN: 1,
      hitCountB: 1,
      hitCountA: 1,
      hitCountQ: 1,
      hitCountEX: 1,
      startingBuffs: [],
      turns: [
        {
          params: { classAffinity: 1, attributeAffinity: 1, targetDamage: 0, dtdr: 100, dsr: 0 },
          buffs: [],
          card1: card('buster'),
          card2: card('arts'),
          card3: card('quick'),
          card4: card('extra')
        }
      ]
    });
    expect(result).toEqual([
      {
        baseDamages: [460, 391, 372.6000061035156, 690],
        constantDamages: [0, 0, 0, 0],
        nps: [10, 55, 30, 20],
        minStars: [0, 0, 2, 1],
        maxStars: [1, 1, 3, 2],
        minStarRates: [40, 30, 209.99, 129.99],
        maxStarRates: [70, 60, 239.99, 159.99],
        passRate: 100,
        atkBuffs: [0, 0, 0, 0],
        cardBuffs: [0, 0, 0, 0],
        npOrCrBuffs: [0, 0, 0, 0],
        spBuffs: [0, 0, 0, 0],
        damageMins: [414, 351, 335, 621],
        damageMeds: [460, 391, 372, 690],
        damageMaxes: [505, 429, 409, 758],
        selectedCards: ['buster', 'arts', 'quick', 'EX'],
        targetDamage: 0
      }
    ]);
  });

  it('applies conversion defaults without mutating the source object', () => {
    const buff = { id: 'buff', name: 'buff', type: 'atkBuff' as const, amount: null, turn: -1, count: -1 };
    const convertedBuff = convertBuffForCalc(buff);
    expect(convertedBuff).toEqual({ ...buff, amount: 0, turn: -1, count: -1 });
    const source = {
      id: 'turn',
      params: { classAffinity: 1, attributeAffinity: 1, targetDamage: null, dtdr: null, dsr: null },
      buffs: [buff],
      card1: card('buster'),
      card2: card('arts'),
      card3: card('quick'),
      card4: card('extra')
    };
    expect(convertTurnForCalc(source)).toMatchObject({
      params: { targetDamage: 0, dtdr: 0, dsr: 0 },
      buffs: [convertedBuff]
    });
    expect(source.params.targetDamage).toBeNull();
  });

  it('distinguishes noDamage from nothing', () => {
    const result = calculateDamages({
      servantClass: 'saber',
      servantAttribute: 'human',
      atk: 1000,
      npColor: 'arts',
      npValue: 1,
      footprintB: 0,
      footprintA: 0,
      footprintQ: 0,
      npGain: 10,
      starRate: 10,
      hitCountN: 1,
      hitCountB: 1,
      hitCountA: 1,
      hitCountQ: 1,
      hitCountEX: 1,
      startingBuffs: [],
      turns: [
        {
          params: { classAffinity: 1, attributeAffinity: 1, targetDamage: 1000, dtdr: 100, dsr: 0 },
          buffs: [],
          card1: card('buster', 'noDamage'),
          card2: card('arts', 'nothing'),
          card3: card('quick'),
          card4: card('extra')
        }
      ]
    });
    expect(result[0]).toMatchObject({
      baseDamages: [0, 0, 372.6000061035156, 690],
      nps: [10, 0, 30, 20],
      minStarRates: [40, 0, 209.99, 129.99],
      maxStarRates: [70, 0, 239.99, 159.99],
      minStars: [0, 0, 2, 1],
      maxStars: [1, 0, 3, 2],
      damageMeds: [0, 0, 372, 690]
    });
  });

  it('expires turn-limited and count-limited buffs at the correct time', () => {
    const atkBuff = { id: 'atk', name: 'atk', type: 'atkBuff' as const, amount: 100, turn: 1, count: -1 };
    const countBuff = { id: 'count', name: 'count', type: 'damagePlus' as const, amount: 50, turn: -1, count: 1 };
    const makeTurn = (id: string) => ({
      id,
      params: { classAffinity: 1, attributeAffinity: 1, targetDamage: 0, dtdr: 100, dsr: 0 },
      buffs: [] as CalcBuff[],
      card1: card('buster'),
      card2: card('arts'),
      card3: card('quick'),
      card4: card('extra')
    });
    const turns = [makeTurn('1'), makeTurn('2')];
    turns[0]!.buffs = [convertBuffForCalc(atkBuff), convertBuffForCalc(countBuff)];
    const result = calculateDamages({
      servantClass: 'saber',
      servantAttribute: 'human',
      atk: 1000,
      npColor: 'arts',
      npValue: 100,
      footprintB: 0,
      footprintA: 0,
      footprintQ: 0,
      npGain: 10,
      starRate: 10,
      hitCountN: 1,
      hitCountB: 1,
      hitCountA: 1,
      hitCountQ: 1,
      hitCountEX: 1,
      startingBuffs: [],
      turns
    });
    expect(result[0]!.atkBuffs[0]).toBe(100);
    expect(result[0]!.damageMeds[0]).toBe(970);
    expect(result[1]!.atkBuffs[0]).toBe(0);
    expect(result[1]!.damageMeds[0]).toBe(460);
  });

  it('matches master for the supplied four-turn input JSON', () => {
    const form = JSON.parse(readFileSync(new URL('./__fixtures__/テストデータ.json', import.meta.url), 'utf8'));
    const result = calculateDamages({
      servantClass: form.servantClass,
      servantAttribute: form.servantAttribute,
      atk: form.servantAtk + form.craftEssenceAtk,
      npColor: form.npColor,
      npValue: form.npValue ?? 0,
      footprintB: form.footprintB ?? 0,
      footprintA: form.footprintA ?? 0,
      footprintQ: form.footprintQ ?? 0,
      npGain: form.npGain ?? 0,
      starRate: form.starRate ?? 0,
      hitCountN: form.hitCountN ?? 0,
      hitCountB: form.hitCountB ?? 0,
      hitCountA: form.hitCountA ?? 0,
      hitCountQ: form.hitCountQ ?? 0,
      hitCountEX: form.hitCountEX ?? 0,
      startingBuffs: form.startingBuffs.map(convertBuffForCalc),
      turns: form.turns.map(convertTurnForCalc)
    });
    expect(result).toEqual([
      {
        baseDamages: [+114619.953125, +121024.65625, +20394.89453125, +47303.47265625],
        constantDamages: [0, 0, 0, 0],
        nps: [7.38, 2.46, 11.48, 6.15],
        minStars: [0, 0, 0, 10],
        maxStars: [6, 3, 4, 15],
        minStarRates: [61.8, 96.79, 61.8, 261.8],
        maxStarRates: [91.8, 126.8, 91.8, 291.79],
        passRate: 26.09,
        atkBuffs: [0, 0, 0, 0],
        cardBuffs: [20, 20, 20, 100],
        npOrCrBuffs: [10, 170, 0, 0],
        spBuffs: [30, 30, 30, 30],
        damageMins: [103157, 108922, 18355, 42573],
        damageMeds: [114619, 121024, 20394, 47303],
        damageMaxes: [125967, 133006, 22413, 51986],
        selectedCards: ['noblePhantasm', 'buster', 'arts', 'EX'],
        targetDamage: 310000
      },
      {
        baseDamages: [+60789.5078125, +20332.142578125, +23720.833984375, +16374.279296875],
        constantDamages: [0, 0, 0, 0],
        nps: [8.82, 14.76, 14.75, 7.35],
        minStars: [0, 10, 10, 10],
        maxStars: [6, 15, 15, 15],
        minStarRates: [74.8, 224.79, 274.79, 274.8],
        maxStarRates: [104.8, 254.79, 300, 300],
        passRate: 59.55,
        atkBuffs: [0, 0, 0, 0],
        cardBuffs: [20, 20, 20, 100],
        npOrCrBuffs: [10, 110, 110, 0],
        spBuffs: [0, 0, 0, 0],
        damageMins: [54710, 18298, 21348, 14736],
        damageMeds: [60789, 20332, 23720, 16374],
        damageMaxes: [66807, 22345, 26069, 17995],
        selectedCards: ['noblePhantasm', 'quick', 'quick', 'EX'],
        targetDamage: 119994
      },
      {
        baseDamages: [+43577.28515625, +11177.970703125, +58150.66796875, +35818.734375],
        constantDamages: [+3866.800048828125, +3866.800048828125, +3866.800048828125, 0],
        nps: [0, 0, 0, 4.9],
        minStars: [3, 0, 3, 10],
        maxStars: [6, 3, 6, 15],
        minStarRates: [109.8, 89.8, 124.8, 274.8],
        maxStarRates: [139.8, 119.79, 154.8, 300],
        passRate: 100,
        atkBuffs: [0, 0, 0, 0],
        cardBuffs: [70, 20, 70, 100],
        npOrCrBuffs: [70, 0, 70, 0],
        spBuffs: [0, 0, 0, 0],
        damageMins: [+43086, +13926, +56202, 32236],
        damageMeds: [+47444, +15044, 62017, 35818],
        damageMaxes: [+51758, +16151, +67774, 39364],
        selectedCards: ['buster', 'buster', 'buster', 'EX'],
        targetDamage: 119994
      },
      {
        baseDamages: [+40526.33984375, +30861.287109375, +26827.130859375, +16374.279296875],
        constantDamages: [0, 0, 0, 0],
        nps: [8.82, 2.94, 27.52, 7.35],
        minStars: [0, 3, 0, 10],
        maxStars: [6, 6, 4, 15],
        minStarRates: [74.8, 109.8, 94.8, 274.8],
        maxStarRates: [104.8, 139.8, 124.8, 300],
        passRate: 5.87,
        atkBuffs: [0, 0, 0, 0],
        cardBuffs: [20, 20, 20, 100],
        npOrCrBuffs: [10, 70, 90, 0],
        spBuffs: [0, 0, 0, 0],
        damageMins: [36473, 27775, 24144, 14736],
        damageMeds: [40526, 30861, 26827, 16374],
        damageMaxes: [44538, 33916, 29483, 17995],
        selectedCards: ['noblePhantasm', 'buster', 'arts', 'EX'],
        targetDamage: 119994
      }
    ]);
  });
});
