import { DatabaseOutlined } from '@ant-design/icons';
import { DialogActions, DialogTitle } from '@mui/material';
import { useState } from 'react';
import styled from 'styled-components';
import { Compact } from '../../components/Compact';
import { CompactItemText } from '../../components/CompactItemText';
import { Dialog } from '../../components/Dialog';
import { DialogContent } from '../../components/DialogContent';
import { FormContainer } from '../../components/FormContainer';
import { Input } from '../../components/Input';
import { InputNumber } from '../../components/InputNumber';
import { PrimaryButton } from '../../components/Button.tsx/PrimaryButton';
import { PrimaryOutlinedButton } from '../../components/Button.tsx/PrimaryOutlinedButton';
import { Select } from '../../components/Select';
import {
  cardColors,
  cardTypeOptions,
  enemyAttrOptions,
  enemyClassOptions,
  localizedServantClass,
  servantClasses
} from '../../data/options';
import type { BuffType, Card, CardColor, CardType, ServantClass } from '../../data/types';
import servantData from '../../data/servant_data';
import { ServantAutoFill } from '../../components/ServantAutoFill';
import { GOLD_ATK_FOU_MAX, GRAND_SERVANT_ATK_BONUS, SILVER_ATK_FOU_MAX } from '../../data/constants';
import { AddTemplateBuffsButton } from '../../components/AddTemplateBuffsButton';
import { classScores, templateBuffs } from '../../data/templateBuffs';

interface AddCardPerformanceModalProps {
  open: boolean;
  onCancel: () => void;
  onSubmit: (card: CardPerformanceInput) => void;
  initialValues: CardPerformanceInput;
}

export interface CardPerformanceInput {
  servantName: string;
  servantClass: ServantClass;
  cardType: CardType;
  card: Card;
  npColor: CardColor;
  isCritical: boolean;
  starRate: number | null;
  dsr: number | null;
  npValue: number | null;
  servantAtk: number | null;
  craftEssenceAtk: number | null;
  footprint: number | null;
  classAffinity: string;
  attributeAffinity: string;
  atkBuff: number | null;
  busterBuff: number | null;
  artsBuff: number | null;
  quickBuff: number | null;
  extraBuff: number | null;
  busterPowerBuff: number | null;
  artsPowerBuff: number | null;
  quickPowerBuff: number | null;
  extraPowerBuff: number | null;
  cardIfCriticalBuff: number | null;
  noblePhantasmBuff: number | null;
  criticalBuff: number | null;
  busterCriticalBuff: number | null;
  artsCriticalBuff: number | null;
  quickCriticalBuff: number | null;
  spBuff: number | null;
  specialDef: number | null;
  npValueUp: number | null;
  npSuperEffectiveCorrection: number;
  damagePlus: number | null;
  starGetBuff: number | null;
  hitDistribution: string;
  hitDistributions?: {
    buster: number[];
    arts: number[];
    quick: number[];
    extra: number[];
    np: number[];
  };
  rngBeforeDamage: number;
  rngAfterDamage: number;
}

const Section = styled.section`
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin: 8px 0 18px;
`;

const cardOptions = [...cardTypeOptions, { value: 'extra' as const, label: 'EX' }];

const ServantAutoFillWrapper = styled.div`
  padding: 16px;
`;
function AutoFillModal(props: {
  open: boolean;
  onClose: () => void;
  onComplete: (input: { servantIndex: string; isLv120: boolean; hasGoldFou: boolean; isGrandServant: boolean }) => void;
}) {
  const [servantIndex, setServantIndex] = useState<string | null>(null);
  const [isLv120, setIsLv120] = useState<boolean>(false);
  const [hasGoldFou, setHasGoldFou] = useState<boolean>(false);
  const [isGrandServant, setIsGrandServant] = useState<boolean>(false);
  const handleComplete = () => {
    if (!servantIndex) return;
    props.onComplete({
      servantIndex,
      isLv120,
      hasGoldFou,
      isGrandServant
    });
  };
  return (
    <Dialog open={props.open} onClose={props.onClose}>
      <DialogTitle>サーヴァント選択・初期値入力</DialogTitle>
      <DialogContent>
        <ServantAutoFillWrapper>
          <ServantAutoFill
            checks={[
              { value: isLv120, onChange: setIsLv120, label: 'Lv120' },
              { value: hasGoldFou, onChange: setHasGoldFou, label: '金フォウ' },
              { value: isGrandServant, onChange: setIsGrandServant, label: 'グランド' }
            ]}
            servantIndex={servantIndex}
            onChangeServantIndex={setServantIndex}
            onComplete={handleComplete}
            annotation={<div>※ ATK銀フォウ込みで入力されます</div>}
          />
        </ServantAutoFillWrapper>
      </DialogContent>
    </Dialog>
  );
}

function convertBuff(buff: { type: BuffType; value: number }): {
  key:
    | Exclude<BuffType, 'npGetBuff' | 'damageSpecialBuff' | 'spDef' | 'cardCriticalBuff'>
    | 'cardIfCriticalBuff'
    | 'specialDef';
  amount: number;
} | null {
  const buffKey =
    buff.type === 'cardCriticalBuff' ? 'cardIfCriticalBuff' : buff.type === 'spDef' ? 'specialDef' : buff.type;
  if (buffKey === 'npGetBuff' || buffKey === 'damageSpecialBuff') return null;
  return { key: buffKey, amount: buff.value };
}

export function AddCardPerformanceModal({ open, onCancel, onSubmit, initialValues }: AddCardPerformanceModalProps) {
  const [values, setValues] = useState<CardPerformanceInput>(initialValues);

  const [isAutoFillModalOpen, setIsAutoFillModalOpen] = useState(false);

  const handleAutoFillComplete = (input: {
    servantIndex: string;
    isLv120: boolean;
    hasGoldFou: boolean;
    isGrandServant: boolean;
  }) => {
    const servant = servantData.servants.find((s) => s.id === input.servantIndex);
    if (!servant) {
      return;
    }
    const servantAtk =
      SILVER_ATK_FOU_MAX +
      (input.isLv120 ? Number(servant.atk120) : Number(servant.atkMax)) +
      (input.hasGoldFou ? GOLD_ATK_FOU_MAX : 0) +
      (input.isGrandServant ? GRAND_SERVANT_ATK_BONUS : 0);
    const buffs = {
      atkBuff: 0,
      busterBuff: 0,
      artsBuff: 0,
      quickBuff: 0,
      extraBuff: 0,
      busterPowerBuff: 0,
      artsPowerBuff: 0,
      quickPowerBuff: 0,
      extraPowerBuff: 0,
      cardIfCriticalBuff: 0,
      noblePhantasmBuff: 0,
      criticalBuff: 0,
      busterCriticalBuff: 0,
      artsCriticalBuff: 0,
      quickCriticalBuff: 0,
      spBuff: 0,
      specialDef: 0,
      npValueUp: 0,
      npSuperEffectiveCorrection: 100,
      damagePlus: 0,
      starGetBuff: 0
    };
    for (const buff of servant.classPassive) {
      const converted = convertBuff(buff);
      if (converted) {
        buffs[converted.key] = buffs[converted.key] + converted.amount;
      }
    }
    setValues((previous) => {
      return {
        ...previous,
        servantName: `${servant.name}${servant.anotherVersionName ? ` [${servant.anotherVersionName}]` : ''} (${localizedServantClass[servant.className]})`,
        servantClass: servant.className,
        servantAtk,
        npColor: servant.noblePhantasm.card,
        npValue: servant.noblePhantasm.value,
        starRate: servant.starGen,
        hitDistributions: servant.hitDistributions,
        hitDistribution:
          servant.hitDistributions[previous.cardType === 'noblePhantasm' ? 'np' : previous.cardType].join(','),
        ...buffs
      };
    });
    setIsAutoFillModalOpen(false);
  };

  const addClassScores = () => {
    setValues((previous) => {
      const updated = { ...previous };
      for (const buff of classScores) {
        if (buff.amount == null) continue;
        const converted = convertBuff({ type: buff.type, value: buff.amount });
        if (converted) {
          updated[converted.key] = (updated[converted.key] || 0) + converted.amount;
        }
      }
      return updated;
    });
  };

  const handleTemplateBuffSelect = (value: string) => {
    const buff = templateBuffs.find((buff) => buff.name === value);
    if (buff?.amount != null) {
      const converted = convertBuff({ type: buff.type, value: buff.amount });
      if (converted) {
        setValues((previous) => {
          const updatedBuffs = { ...previous };
          updatedBuffs[converted.key] = (updatedBuffs[converted.key] || 0) + converted.amount;
          return updatedBuffs;
        });
      }
    }
  };

  const handleAdd = () => {
    onSubmit(values);
  };

  return (
    <Dialog open={open} onClose={onCancel} fullWidth>
      <DialogTitle>カード情報を入力</DialogTitle>
      <DialogContent>
        <Section>
          <FormContainer>
            <PrimaryOutlinedButton startIcon={<DatabaseOutlined />} onClick={() => setIsAutoFillModalOpen(true)}>
              サーヴァント選択
            </PrimaryOutlinedButton>
            <Compact style={{ width: '100%' }}>
              <Input
                placeholder="サーヴァント名"
                value={values.servantName}
                onChange={(event) => setValues((previous) => ({ ...previous, servantName: event.target.value }))}
                style={{ flex: 1, minWidth: 120, maxWidth: 240 }}
              />
              <Select
                style={{ width: 52 }}
                options={servantClasses}
                value={values.servantClass}
                onValueChange={(value) => setValues((previous) => ({ ...previous, servantClass: value }))}
              />
            </Compact>
            <Compact>
              <CompactItemText>ATK</CompactItemText>
              <InputNumber
                style={{ width: 76 }}
                value={values.servantAtk}
                onValueChange={(value) => setValues((previous) => ({ ...previous, servantAtk: value }))}
              />
              <CompactItemText>礼装ATK</CompactItemText>
              <InputNumber
                style={{ width: 76 }}
                value={values.craftEssenceAtk}
                onValueChange={(value) => setValues((previous) => ({ ...previous, craftEssenceAtk: value }))}
              />
            </Compact>
            <Compact>
              <CompactItemText>宝具</CompactItemText>
              <Select
                options={cardColors}
                value={values.npColor}
                onValueChange={(value) => setValues((previous) => ({ ...previous, npColor: value }))}
              />
              <InputNumber
                style={{ width: 70 }}
                value={values.npValue}
                onValueChange={(value) => setValues((previous) => ({ ...previous, npValue: value }))}
              />
              <CompactItemText>%</CompactItemText>
              <CompactItemText>スター発生率</CompactItemText>
              <InputNumber
                style={{ width: 70 }}
                value={values.starRate}
                onValueChange={(value) => setValues((previous) => ({ ...previous, starRate: value }))}
              />
              <CompactItemText>%</CompactItemText>
            </Compact>
          </FormContainer>
          <AutoFillModal
            open={isAutoFillModalOpen}
            onClose={() => setIsAutoFillModalOpen(false)}
            onComplete={handleAutoFillComplete}
          />
        </Section>
        <Section>
          <FormContainer style={{ gap: 4, width: '100%' }}>
            <Compact>
              <CompactItemText>カード</CompactItemText>
              <Select
                options={cardOptions}
                value={values.cardType}
                onValueChange={(cardType) =>
                  setValues((previous) => {
                    const card: Card = (() => {
                      switch (cardType) {
                        case 'noblePhantasm':
                          return {
                            category: 'noblePhantasm',
                            color: previous.npColor
                          };
                        case 'extra':
                          return {
                            category: 'extra',
                            color: 'extra'
                          };
                        default:
                          return {
                            category: 'normal',
                            color: cardType
                          };
                      }
                    })();
                    return {
                      ...previous,
                      cardType,
                      hitDistribution: previous.hitDistributions
                        ? previous.hitDistributions[cardType === 'noblePhantasm' ? 'np' : cardType].join(',')
                        : previous.hitDistribution,
                      card
                    };
                  })
                }
              />
              {values.card.category === 'normal' && (
                <>
                  <label
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                      padding: '0 6px',
                      border: '1px solid black',
                      borderLeft: '0',
                      backgroundColor: 'white'
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={values.isCritical}
                      onChange={(event) => setValues((previous) => ({ ...previous, isCritical: event.target.checked }))}
                    />
                    クリティカル
                  </label>
                  <CompactItemText>足跡</CompactItemText>
                  <InputNumber
                    style={{ width: 70 }}
                    value={values.footprint}
                    onValueChange={(footprint) => setValues((previous) => ({ ...previous, footprint }))}
                  />
                </>
              )}
            </Compact>
            <Compact>
              <CompactItemText>クラス相性</CompactItemText>
              <Select
                options={enemyClassOptions}
                style={{ width: 60 }}
                value={values.classAffinity}
                onValueChange={(value) => setValues((previous) => ({ ...previous, classAffinity: value }))}
              />
              <CompactItemText>属性相性</CompactItemText>
              <Select
                options={enemyAttrOptions}
                style={{ width: 60 }}
                value={values.attributeAffinity}
                onValueChange={(value) => setValues((previous) => ({ ...previous, attributeAffinity: value }))}
              />
              <CompactItemText>DSR</CompactItemText>
              <InputNumber
                style={{ width: 60 }}
                value={values.dsr}
                onValueChange={(dsr) => setValues((previous) => ({ ...previous, dsr }))}
              />
            </Compact>
            <Compact>
              <CompactItemText>ヒット配分 (%)</CompactItemText>
              <Input
                value={values.hitDistribution}
                onChange={(event) => setValues((previous) => ({ ...previous, hitDistribution: event.target.value }))}
                style={{ width: 120 }}
              />
            </Compact>
            <Compact>
              <CompactItemText>ダメージ前消費乱数</CompactItemText>
              <InputNumber
                min={0}
                step={1}
                style={{ width: 60 }}
                value={values.rngBeforeDamage}
                onValueChange={(rngBeforeDamage) =>
                  setValues((previous) => ({ ...previous, rngBeforeDamage: rngBeforeDamage ?? 0 }))
                }
              />
              <CompactItemText>後</CompactItemText>
              <InputNumber
                min={0}
                step={1}
                style={{ width: 60 }}
                value={values.rngAfterDamage}
                onValueChange={(rngAfterDamage) =>
                  setValues((previous) => ({ ...previous, rngAfterDamage: rngAfterDamage ?? 0 }))
                }
              />
            </Compact>
          </FormContainer>
        </Section>
        <Section>
          <FormContainer style={{ gap: 2, width: '100%' }}>
            <Compact>
              <PrimaryOutlinedButton onClick={addClassScores}>スコア</PrimaryOutlinedButton>
              <AddTemplateBuffsButton onSelect={handleTemplateBuffSelect} />
            </Compact>
            <Compact>
              <CompactItemText>攻</CompactItemText>
              <InputNumber
                step={1}
                style={{ width: 60 }}
                value={values.atkBuff}
                onValueChange={(atkBuff) => setValues((previous) => ({ ...previous, atkBuff }))}
              />
            </Compact>
            {values.card.color === 'buster' && (
              <Compact>
                <CompactItemText>B</CompactItemText>
                <InputNumber
                  step={1}
                  style={{ width: 60 }}
                  value={values.busterBuff}
                  onValueChange={(busterBuff) => setValues((previous) => ({ ...previous, busterBuff }))}
                />
                <CompactItemText>B威力</CompactItemText>
                <InputNumber
                  step={1}
                  style={{ width: 60 }}
                  value={values.busterPowerBuff}
                  onValueChange={(busterPowerBuff) => setValues((previous) => ({ ...previous, busterPowerBuff }))}
                />
              </Compact>
            )}
            {values.card.color === 'arts' && (
              <Compact>
                <CompactItemText>A</CompactItemText>
                <InputNumber
                  step={1}
                  style={{ width: 60 }}
                  value={values.artsBuff}
                  onValueChange={(artsBuff) => setValues((previous) => ({ ...previous, artsBuff }))}
                />
                <CompactItemText>A威力</CompactItemText>
                <InputNumber
                  step={1}
                  style={{ width: 60 }}
                  value={values.artsPowerBuff}
                  onValueChange={(artsPowerBuff) => setValues((previous) => ({ ...previous, artsPowerBuff }))}
                />
              </Compact>
            )}
            {values.card.color === 'quick' && (
              <Compact>
                <CompactItemText>Q</CompactItemText>
                <InputNumber
                  step={1}
                  style={{ width: 60 }}
                  value={values.quickBuff}
                  onValueChange={(quickBuff) => setValues((previous) => ({ ...previous, quickBuff }))}
                />
                <CompactItemText>Q威力</CompactItemText>
                <InputNumber
                  step={1}
                  style={{ width: 60 }}
                  value={values.quickPowerBuff}
                  onValueChange={(quickPowerBuff) => setValues((previous) => ({ ...previous, quickPowerBuff }))}
                />
              </Compact>
            )}
            {values.card.color === 'extra' && (
              <Compact>
                <CompactItemText>EX</CompactItemText>
                <InputNumber
                  step={1}
                  style={{ width: 60 }}
                  value={values.extraBuff}
                  onValueChange={(extraBuff) => setValues((previous) => ({ ...previous, extraBuff }))}
                />
                <CompactItemText>EX威力</CompactItemText>
                <InputNumber
                  step={1}
                  style={{ width: 60 }}
                  value={values.extraPowerBuff}
                  onValueChange={(extraPowerBuff) => setValues((previous) => ({ ...previous, extraPowerBuff }))}
                />
              </Compact>
            )}
            {values.card.category === 'noblePhantasm' ? (
              <Compact>
                <CompactItemText>宝具</CompactItemText>
                <InputNumber
                  step={1}
                  style={{ width: 60 }}
                  value={values.noblePhantasmBuff}
                  onValueChange={(noblePhantasmBuff) => setValues((previous) => ({ ...previous, noblePhantasmBuff }))}
                />
                <CompactItemText>特攻宝具</CompactItemText>
                <InputNumber
                  step={1}
                  style={{ width: 60 }}
                  value={values.npSuperEffectiveCorrection}
                  onValueChange={(npSuperEffectiveCorrection) =>
                    setValues((previous) => ({
                      ...previous,
                      npSuperEffectiveCorrection: npSuperEffectiveCorrection ?? 100
                    }))
                  }
                />
              </Compact>
            ) : (
              values.card.category === 'normal' &&
              values.isCritical && (
                <Compact>
                  <CompactItemText>クリ</CompactItemText>
                  <InputNumber
                    step={1}
                    style={{ width: 52 }}
                    value={values.criticalBuff}
                    onValueChange={(criticalBuff) => setValues((previous) => ({ ...previous, criticalBuff }))}
                  />
                  {values.card.color === 'buster' && (
                    <>
                      <CompactItemText>Bクリ</CompactItemText>
                      <InputNumber
                        step={1}
                        style={{ width: 52 }}
                        value={values.busterCriticalBuff}
                        onValueChange={(busterCriticalBuff) =>
                          setValues((previous) => ({ ...previous, busterCriticalBuff }))
                        }
                      />
                    </>
                  )}
                  {values.card.color === 'arts' && (
                    <>
                      <CompactItemText>Aクリ</CompactItemText>
                      <InputNumber
                        step={1}
                        style={{ width: 52 }}
                        value={values.artsCriticalBuff}
                        onValueChange={(artsCriticalBuff) =>
                          setValues((previous) => ({ ...previous, artsCriticalBuff }))
                        }
                      />
                    </>
                  )}
                  {values.card.color === 'quick' && (
                    <>
                      <CompactItemText>Qクリ</CompactItemText>
                      <InputNumber
                        step={1}
                        style={{ width: 52 }}
                        value={values.quickCriticalBuff}
                        onValueChange={(quickCriticalBuff) =>
                          setValues((previous) => ({ ...previous, quickCriticalBuff }))
                        }
                      />
                    </>
                  )}
                  <CompactItemText>クリ時色</CompactItemText>
                  <InputNumber
                    step={1}
                    style={{ width: 52 }}
                    value={values.cardIfCriticalBuff}
                    onValueChange={(cardIfCriticalBuff) =>
                      setValues((previous) => ({ ...previous, cardIfCriticalBuff }))
                    }
                  />
                </Compact>
              )
            )}
            <Compact>
              <CompactItemText>特攻</CompactItemText>
              <InputNumber
                step={1}
                style={{ width: 52 }}
                value={values.spBuff}
                onValueChange={(spBuff) => setValues((previous) => ({ ...previous, spBuff }))}
              />
              <CompactItemText>特殊耐性</CompactItemText>
              <InputNumber
                step={1}
                style={{ width: 52 }}
                value={values.specialDef}
                onValueChange={(specialDef) => setValues((previous) => ({ ...previous, specialDef }))}
              />
            </Compact>
            <Compact>
              <CompactItemText>ダメージ＋</CompactItemText>
              <InputNumber
                step={1}
                style={{ width: 52 }}
                value={values.damagePlus}
                onValueChange={(damagePlus) => setValues((previous) => ({ ...previous, damagePlus }))}
              />
              <CompactItemText>星発生</CompactItemText>
              <InputNumber
                step={1}
                style={{ width: 52 }}
                value={values.starGetBuff}
                onValueChange={(starGetBuff) => setValues((previous) => ({ ...previous, starGetBuff }))}
              />
            </Compact>
          </FormContainer>
        </Section>
      </DialogContent>
      <DialogActions>
        <PrimaryOutlinedButton onClick={onCancel}>キャンセル</PrimaryOutlinedButton>
        <PrimaryButton onClick={handleAdd}>決定</PrimaryButton>
      </DialogActions>
    </Dialog>
  );
}
