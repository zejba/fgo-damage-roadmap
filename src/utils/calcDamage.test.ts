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
    expect(calcCardDamage({
      selectedColors: colors, cardIndex: 0, cardType: 'buster', isCritical: false,
      npColor: 'arts', npValue: 100, correctedAtk: 1000, classAffinity: 1, attributeAffinity: 1,
      buffs: {
        atk: 0, card: 0, cardPower: 0, cardIfCritical: 0, noblePhantasm: 0, critical: 0,
        special: 0, specialDef: 0, npValueUp: 0, npSuperEffectiveCorrection: 0, damagePlus: 0
      }
    })).toEqual({ baseDamage: 115, constantDamage: 0, damageCoefficient: 1,
      cardCorrectionValue: 1.5, totalCardBuff: -1 });
  });

  it('calculates NP damage and buster-chain constant damage', () => {
    const buffs = {
      atk: 0, card: 0, cardPower: 0, cardIfCritical: 0, noblePhantasm: 0, critical: 0,
      special: 0, specialDef: 0, npValueUp: 0, npSuperEffectiveCorrection: 0, damagePlus: 0
    };
    const damage = calcCardDamage({ selectedColors: ['buster', 'buster', 'buster'], cardIndex: 1,
      cardType: 'buster', isCritical: false, npColor: 'buster', npValue: 100, correctedAtk: 1000,
      classAffinity: 1, attributeAffinity: 1, buffs });
    expect(damage.baseDamage).toBe(115);
    expect(damage.constantDamage).toBe(200);
    expect(calcCardDamage({ selectedColors: colors, cardIndex: 0, cardType: 'noblePhantasm',
      isCritical: true, npColor: 'arts', npValue: 300, correctedAtk: 1000, classAffinity: 1,
      attributeAffinity: 1, buffs: { ...buffs, npSuperEffectiveCorrection: 150 } }).baseDamage).toBe(0);
  });

  it('calculates NP gain with first Arts bonus and overkill', () => {
    expect(calcCardNp({ selectedColors: colors, cardIndex: 0, cardType: 'arts', isCritical: true,
      overKillCount: 2, npColor: 'arts', cardBuff: 0, cardCriticalBuff: 0, npGain: 10,
      dtdr: 100, npGetBuff: 0, hitCount: 2 })).toBe(240);
  });

  it('calculates star range and rates with partial overkill', () => {
    expect(calcCardStars({ selectedColors: colors, cardIndex: 0, cardType: 'quick', isCritical: false,
      overKillCount: 1, npColor: 'arts', cardBuff: 0, cardCriticalBuff: 0, starRate: 10,
      dsr: 0, starGetBuff: 0, hitCount: 2 })).toEqual({ min: 2, max: 4,
      noOverkillRate: 110, overKillRate: 140 });
  });

  it('returns the pass-rate boundary values without simulating combinations', () => {
    expect(calcPassRate(100, 100, 100, 100, 440)).toBe(0);
    expect(calcPassRate(100, 100, 100, 100, 360)).toBe(100);
    expect(calcPassRate(0, 0, 0, 0, 0)).toBe(100);
    expect(calcPassRate(100, 100, 100, 100, 1000)).toBe(0);
  });

  it('handles EX chains, damage-plus, and critical-only buffs', () => {
    const extra = calcCardDamage({ selectedColors: ['buster', 'buster', 'buster'], cardIndex: 3,
      cardType: 'extra', isCritical: true, npColor: 'arts', npValue: 100, correctedAtk: 1000,
      classAffinity: 1, attributeAffinity: 1,
      buffs: { atk: 0, card: 1, cardPower: 0, cardIfCritical: 100, noblePhantasm: 0,
        critical: 0, special: 0, specialDef: 0, npValueUp: 0, npSuperEffectiveCorrection: 0,
        damagePlus: 25 } });
    expect(extra.baseDamage).toBe(1207.5);
    expect(extra.constantDamage).toBe(25);
    expect(extra.damageCoefficient).toBe(3.5);

    const critical = calcCardDamage({ selectedColors: colors, cardIndex: 1, cardType: 'arts',
      isCritical: true, npColor: 'arts', npValue: 100, correctedAtk: 1000, classAffinity: 1,
      attributeAffinity: 1,
      buffs: { atk: 0, card: 1, cardPower: 0, cardIfCritical: 0, noblePhantasm: 0,
        critical: 0.5, special: 0, specialDef: 0, npValueUp: 0,
        npSuperEffectiveCorrection: 0, damagePlus: 0 } });
    expect(critical.damageCoefficient).toBe(2);
    expect(critical.baseDamage).toBe(1173);
  });

  it('clamps defensive and attack buffs and applies NP correction', () => {
    const result = calcCardDamage({ selectedColors: colors, cardIndex: 0,
      cardType: 'noblePhantasm', isCritical: true, npColor: 'quick', npValue: 200,
      correctedAtk: 1000, classAffinity: 1.1, attributeAffinity: 0.9,
      buffs: { atk: -1.5, card: 1, cardPower: 0, cardIfCritical: 0, noblePhantasm: 0.25,
        critical: 0, special: 0.5, specialDef: 1, npValueUp: 50,
        npSuperEffectiveCorrection: 150, damagePlus: 0 } });
    expect(result.baseDamage).toBeCloseTo(0);
    expect(result.damageCoefficient).toBe(3.75);
  });
});

const card = (type: CardType, damageJudgement: 'default' | 'noDamage' | 'nothing' = 'default') => ({
  params: { type, isCritical: false, damageJudgement, overKillCount: 0 }, buffs: []
});

describe('calculateDamages', () => {
  it('keeps the complete result stable for a basic B-A-Q-EX turn', () => {
    const result = calculateDamages({ servantClass: 'saber', servantAttribute: 'human', atk: 1000,
      npColor: 'arts', npValue: 100, footprintB: 0, footprintA: 0, footprintQ: 0, npGain: 10,
      starRate: 10, hitCountN: 1, hitCountB: 1, hitCountA: 1, hitCountQ: 1, hitCountEX: 1,
      startingBuffs: [], turns: [{
        params: { classAffinity: 1, attributeAffinity: 1, targetDamage: 0, dtdr: 100, dsr: 0 },
        buffs: [], card1: card('buster'), card2: card('arts'), card3: card('quick'), card4: card('extra')
      }]
    });
    expect(result).toEqual([{
      baseDamages: [115, 115, 115, 230], constantDamages: [0, 0, 0, 0],
      nps: [10, 55, 30, 20], minStars: [0, 0, 2, 1], maxStars: [1, 1, 3, 2],
      minStarRates: [40, 30, 210, 130], maxStarRates: [70, 60, 240, 160], passRate: 100,
      atkBuffs: [0, 0, 0, 0], cardBuffs: [0, 0, 0, 0], npOrCrBuffs: [0, 0, 0, 0],
      spBuffs: [0, 0, 0, 0], damage90: [103, 103, 103, 207], damage100: [115, 115, 115, 230],
      damage110: [126, 126, 126, 252], selectedCards: ['buster', 'arts', 'quick', 'EX'], targetDamage: 0
    }]);
  });

  it('applies conversion defaults without mutating the source object', () => {
    const buff = { id: 'buff', name: 'buff', type: 'atkBuff' as const, amount: null, turn: -1, count: -1 };
    const convertedBuff = convertBuffForCalc(buff);
    expect(convertedBuff).toEqual({ ...buff, amount: 0, turn: -1, count: -1 });
    const source = { id: 'turn',
      params: { classAffinity: 1, attributeAffinity: 1, targetDamage: null, dtdr: null, dsr: null },
      buffs: [buff], card1: card('buster'), card2: card('arts'), card3: card('quick'), card4: card('extra') };
    expect(convertTurnForCalc(source)).toMatchObject({ params: { targetDamage: 0, dtdr: 0, dsr: 0 },
      buffs: [convertedBuff] });
    expect(source.params.targetDamage).toBeNull();
  });

  it('distinguishes noDamage from nothing', () => {
    const result = calculateDamages({ servantClass: 'saber', servantAttribute: 'human', atk: 1000,
      npColor: 'arts', npValue: 100, footprintB: 0, footprintA: 0, footprintQ: 0, npGain: 10,
      starRate: 10, hitCountN: 1, hitCountB: 1, hitCountA: 1, hitCountQ: 1, hitCountEX: 1,
      startingBuffs: [], turns: [{
        params: { classAffinity: 1, attributeAffinity: 1, targetDamage: 1000, dtdr: 100, dsr: 0 },
        buffs: [], card1: card('buster', 'noDamage'), card2: card('arts', 'nothing'),
        card3: card('quick'), card4: card('extra')
      }]
    });
    expect(result[0]).toMatchObject({
      baseDamages: [0, 0, 115, 230],
      nps: [10, 0, 30, 20],
      minStars: [0, 0, 2, 1],
      maxStars: [1, 0, 3, 2],
      damage100: [0, 0, 115, 230]
    });
  });

  it('expires turn-limited and count-limited buffs at the correct time', () => {
    const atkBuff = { id: 'atk', name: 'atk', type: 'atkBuff' as const, amount: 100, turn: 1, count: -1 };
    const countBuff = { id: 'count', name: 'count', type: 'damagePlus' as const, amount: 50,
      turn: -1, count: 1 };
    const makeTurn = (id: string) => ({ id, params: { classAffinity: 1, attributeAffinity: 1,
      targetDamage: 0, dtdr: 100, dsr: 0 }, buffs: [] as CalcBuff[], card1: card('buster'), card2: card('arts'),
      card3: card('quick'), card4: card('extra') });
    const turns = [makeTurn('1'), makeTurn('2')];
    turns[0]!.buffs = [convertBuffForCalc(atkBuff), convertBuffForCalc(countBuff)];
    const result = calculateDamages({ servantClass: 'saber', servantAttribute: 'human', atk: 1000,
      npColor: 'arts', npValue: 100, footprintB: 0, footprintA: 0, footprintQ: 0, npGain: 10,
      starRate: 10, hitCountN: 1, hitCountB: 1, hitCountA: 1, hitCountQ: 1, hitCountEX: 1,
      startingBuffs: [], turns });
    expect(result[0]!.atkBuffs[0]).toBe(100);
    expect(result[0]!.damage100[0]).toBe(280);
    expect(result[1]!.atkBuffs[0]).toBe(0);
    expect(result[1]!.damage100[0]).toBe(115);
  });
});
