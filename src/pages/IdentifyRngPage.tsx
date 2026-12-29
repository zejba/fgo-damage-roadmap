import { PlusOutlined } from '@ant-design/icons';
import { useMemo, useState } from 'react';
import styled from 'styled-components';
import { Card } from '../components/Card';
import { Compact } from '../components/Compact';
import { CompactItemText } from '../components/CompactItemText';
import { FormContainer } from '../components/FormContainer';
import { InputNumber } from '../components/InputNumber';
import { PageTitle } from '../components/PageTitle';
import { PrimaryButton } from '../components/Button.tsx/PrimaryButton';
import { PrimaryOutlinedButton } from '../components/Button.tsx/PrimaryOutlinedButton';
import { cardInitial } from '../data/options';
import { AddCardPerformanceModal, CardPerformanceInput } from '../features/IdentifyRng/AddCardPerformanceModal';
import type { CardPerformance } from '../utils/identify-rng/types';
import { identifyRng } from '../utils/identify-rng/identifyRng';
import type { CardOrderForRngIdentification } from '../utils/identify-rng/suggestCardOrdersForRngIdentification';
import { suggestCardOrdersForRngIdentification } from '../utils/identify-rng/suggestCardOrdersForRngIdentification';
import { v4 } from 'uuid';
import { MultiSelect } from '../components/MultiSelect';

interface SavedCardPerformance {
  id: string;
  performance: CardPerformanceInput;
  oneselfCardIds: string[];
}

const circledNumbers = [
  '①',
  '②',
  '③',
  '④',
  '⑤',
  '⑥',
  '⑦',
  '⑧',
  '⑨',
  '⑩',
  '⑪',
  '⑫',
  '⑬',
  '⑭',
  '⑮',
  '⑯',
  '⑰',
  '⑱',
  '⑲',
  '⑳'
];

const OrderList = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
  width: 100%;
`;

const RngSequenceTable = styled.table`
  display: block;
  width: 100%;
  border-collapse: collapse;

  tbody,
  tr {
    display: block;
    width: 100%;
  }

  tr {
    display: flex;
    flex-wrap: wrap;
  }

  td {
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    width: 56px;
    min-height: 38px;
    border: 1px solid #bdbdbd;
    line-height: 1.1;
  }
`;

const RngSequenceBody = styled.tbody`
  width: 100%;
`;

const RngSequenceTableRow = styled.tr`
  width: 100%;
`;

const RngIndex = styled.span`
  color: #666;
  font-size: 0.65rem;
`;

const ActualDamageFields = styled.div`
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 6px;
`;

function getCardTitle(index: number, entry: SavedCardPerformance): string {
  const cardType = entry.performance.cardType;
  const ordinal = circledNumbers[index - 1] ?? `(${index})`;
  return `${ordinal}${entry.performance.servantName.trim() || 'Unknown'} - ${cardInitial[cardType]}`;
}

interface CardDetail {
  title: string;
  performance: CardPerformanceInput;
}

function CardOrderCandidate({
  index,
  order,
  cardDetailsById,
  targetHp,
  unfilledDamagePositionCount,
  onIdentify
}: {
  index: number;
  order: CardOrderForRngIdentification;
  cardDetailsById: Map<string, CardDetail>;
  targetHp: number;
  unfilledDamagePositionCount: number;
  onIdentify: (rngs: ReturnType<typeof identifyRng>['identifiedRngs']) => void;
}) {
  const [isInputOpen, setIsInputOpen] = useState(false);
  const [actualDamageById, setActualDamageById] = useState<Record<string, number | null>>({});

  const canCalculate = order.cards.every((card) => typeof actualDamageById[card.id] === 'number');

  const handleCalculate = () => {
    if (!canCalculate) return;
    const actualCards: (CardPerformance & { actualDamage: number })[] = [];
    for (const orderedCard of order.cards) {
      const cardDetail = cardDetailsById.get(orderedCard.id);
      const actualDamage = actualDamageById[orderedCard.id];
      if (!cardDetail || typeof actualDamage !== 'number') return;
      actualCards.push({ ...convertCardPerformanceToCalcInput(orderedCard.id, cardDetail.performance), actualDamage });
    }
    const result = identifyRng({ cards: actualCards, targetHp });
    if (result.identifiedRngs.length === 0) {
      window.alert('乱数を特定できませんでした。入力を確認してください。');
      return;
    }
    if (result.identifiedRngs.some((rng) => rng.rngValue < 0.9 || rng.rngValue > 1.099)) {
      window.alert(
        `乱数値が範囲外です。入力を確認してください。\n${result.identifiedRngs.map((rng) => rng.rngValue).join(', ')}`
      );
      return;
    }
    onIdentify(result.identifiedRngs);
  };

  return (
    <Card header={`${index + 1}. ${order.cards.map((card) => cardDetailsById.get(card.id)?.title).join(' → ')}`}>
      <FormContainer>
        <span>総乱数消費数: {order.rngConsumptionCountCandidates.join(', ')}</span>
        <span>
          ダメージ乱数位置: {order.cards.map((card) => `[${card.damageRngIndexCandidates.join(', ')}]`).join(' / ')}
          （未特定: {unfilledDamagePositionCount}）
        </span>
        <Compact>
          <PrimaryOutlinedButton onClick={() => setIsInputOpen((previous) => !previous)}>
            {isInputOpen ? '閉じる' : '実測値を入力'}
          </PrimaryOutlinedButton>
        </Compact>
        {isInputOpen && (
          <ActualDamageFields>
            {order.cards.map((card) => (
              <Compact key={card.id}>
                <CompactItemText>{cardDetailsById.get(card.id)?.title}</CompactItemText>
                <InputNumber
                  min={0}
                  style={{ width: 110 }}
                  value={actualDamageById[card.id] ?? null}
                  onValueChange={(actualDamage) =>
                    setActualDamageById((previous) => ({ ...previous, [card.id]: actualDamage }))
                  }
                  placeholder="実測ダメージ"
                />
              </Compact>
            ))}
            <PrimaryButton disabled={!canCalculate} onClick={handleCalculate}>
              計算
            </PrimaryButton>
          </ActualDamageFields>
        )}
      </FormContainer>
    </Card>
  );
}

function convertCardPerformanceToCalcInput(id: string, performance: CardPerformanceInput): CardPerformance {
  const atk =
    (performance.servantAtk ?? 0) +
    (performance.card.category === 'normal' ? (performance.footprint ?? 0) : 0) +
    (performance.craftEssenceAtk ?? 0);
  return {
    id,
    card: performance.card,
    isCritical: performance.isCritical,
    starRate: (performance.starRate ?? 0) * 10,
    dsr: (performance.dsr ?? 0) * 10,
    npValue: (performance.npValue ?? 0) * 10,
    atk,
    className: performance.servantClass,
    classAffinity: Number(performance.classAffinity),
    attributeAffinity: Number(performance.attributeAffinity),
    buffs: {
      atk: (performance.atkBuff ?? 0) * 10,
      card: (performance[`${performance.card.color}Buff`] ?? 0) * 10,
      cardPower: (performance[`${performance.card.color}PowerBuff`] ?? 0) * 10,
      cardIfCritical: (performance.cardIfCriticalBuff ?? 0) * 10,
      noblePhantasm: (performance.noblePhantasmBuff ?? 0) * 10,
      critical:
        performance.card.category === 'normal'
          ? ((performance.criticalBuff ?? 0) + (performance[`${performance.card.color}CriticalBuff`] ?? 0)) * 10
          : 0,
      sp: (performance.spBuff ?? 0) * 10,
      damageSpecial: 0,
      specialDef: (performance.specialDef ?? 0) * 10,
      npValueUp: (performance.npValueUp ?? 0) * 10,
      npSuperEffectiveCorrection: (performance.npSuperEffectiveCorrection ?? 0) * 10,
      damagePlus: performance.damagePlus ?? 0,
      starGet: (performance.starGetBuff ?? 0) * 10
    },
    hitDistribution: performance.hitDistribution.split(',').map(Number),
    randCounts: {
      beforeDamage: performance.rngBeforeDamage,
      afterDamage: performance.rngAfterDamage
    }
  };
}

const defaultValues: CardPerformanceInput = {
  servantName: '',
  servantClass: 'saber',
  cardType: 'buster',
  card: {
    category: 'normal',
    color: 'buster'
  },
  npColor: 'buster',
  isCritical: true,
  starRate: null,
  dsr: null,
  npValue: null,
  servantAtk: null,
  craftEssenceAtk: null,
  footprint: null,
  classAffinity: '1',
  attributeAffinity: '1',
  atkBuff: null,
  busterBuff: null,
  artsBuff: null,
  quickBuff: null,
  extraBuff: null,
  busterPowerBuff: null,
  artsPowerBuff: null,
  quickPowerBuff: null,
  extraPowerBuff: null,
  cardIfCriticalBuff: null,
  noblePhantasmBuff: null,
  criticalBuff: null,
  busterCriticalBuff: null,
  artsCriticalBuff: null,
  quickCriticalBuff: null,
  spBuff: null,
  specialDef: null,
  npValueUp: null,
  npSuperEffectiveCorrection: 100,
  damagePlus: null,
  starGetBuff: null,
  hitDistribution: '100',
  rngBeforeDamage: 0,
  rngAfterDamage: 0
};

function IdentifyRngPage() {
  const [targetHp, setTargetHp] = useState<number | null>(null);
  const [cards, setCards] = useState<SavedCardPerformance[]>([]);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [initialValues, setInitialValues] = useState<CardPerformanceInput>(defaultValues);

  const [identifiedRngValues, setIdentifiedRngValues] = useState<Map<number, number[]>>(() => new Map());
  const [sequenceShift, setSequenceShift] = useState(0);

  const cardOrders = useMemo(() => {
    const selectableCards = cards.filter((entry) => entry.performance.cardType !== 'extra');
    if (targetHp === null) return [];
    const extraCards = cards
      .filter((entry) => entry.performance.cardType === 'extra')
      .map((entry) => ({
        ...convertCardPerformanceToCalcInput(entry.id, entry.performance),
        oneselfCardIds: entry.oneselfCardIds
      }));
    return suggestCardOrdersForRngIdentification({
      cards: selectableCards.map((entry) => convertCardPerformanceToCalcInput(entry.id, entry.performance)),
      extraCards,
      targetHp
    });
  }, [cards, targetHp]);

  // 特定候補の乱数位置
  const damageRngIndexCandidates = useMemo(() => {
    const damageRngIndexCandidates = new Set(
      cardOrders.flatMap((order) => order.cards.flatMap((card) => card.damageRngIndexCandidates))
    );
    return damageRngIndexCandidates;
  }, [cardOrders]);

  const sequenceEnd = useMemo(
    () => Math.max(...damageRngIndexCandidates, ...identifiedRngValues.keys()),
    [damageRngIndexCandidates, identifiedRngValues]
  );
  const hasSequence = sequenceEnd > 0;

  const cardDetailsById = useMemo<Map<string, CardDetail>>(
    () =>
      new Map(
        cards.map(
          (entry, index) =>
            [entry.id, { title: getCardTitle(index + 1, entry), performance: entry.performance }] as const
        )
      ),
    [cards]
  );

  const recordIdentifiedRngs = (rngs: ReturnType<typeof identifyRng>['identifiedRngs']) => {
    setIdentifiedRngValues((previous) => {
      const next = new Map(previous);
      for (const rng of rngs) {
        const values = next.get(rng.rngIndex) ?? [];
        if (!values.some((value) => value.toFixed(3) === rng.rngValue.toFixed(3))) {
          next.set(rng.rngIndex, [...values, rng.rngValue]);
        }
      }
      return next;
    });
  };

  const shiftRecordedRngValues = (amount: number) => {
    setIdentifiedRngValues(
      (previous) => new Map([...previous].map(([position, values]) => [position + amount, values] as const))
    );
    setSequenceShift((previous) => previous + amount);
  };

  const sortedCardOrders = useMemo(
    () =>
      cardOrders
        .map((order, originalIndex) => {
          const unfilledCount = new Set(
            order.cards
              .flatMap((card) => card.damageRngIndexCandidates)
              .filter((rngIndex) => !identifiedRngValues.has(rngIndex))
          ).size;
          return { order, originalIndex, unfilledCount };
        })
        .sort(
          (first, second) => second.unfilledCount - first.unfilledCount || first.originalIndex - second.originalIndex
        ),
    [cardOrders, identifiedRngValues]
  );

  const handleCardSubmit = (performance: CardPerformanceInput) => {
    if (editingId) {
      setCards((previous) => previous.map((card) => (card.id === editingId ? { ...card, performance } : card)));
    } else {
      setCards((previous) => [...previous, { id: v4(), performance, oneselfCardIds: [] }]);
    }
    setInitialValues(performance);
    setEditingId(null);
    setIsAddModalOpen(false);
  };

  const removeCard = (id: string) => {
    setCards((previous) =>
      previous
        .filter((card) => card.id !== id)
        .map((card) => ({
          ...card,
          oneselfCardIds: card.oneselfCardIds.filter((oneselfCardId) => oneselfCardId !== id)
        }))
    );
  };

  const selectableCardOptions = cards
    .map((entry, index) => ({ id: entry.id, title: getCardTitle(index + 1, entry), entry }))
    .filter((option) => option.entry.performance.cardType !== 'extra')
    .map(({ id, title }) => ({ value: id, label: title }));

  return (
    <>
      <PageTitle>乱数特定</PageTitle>
      <Card header="基本情報" style={{ width: '100%' }}>
        <FormContainer>
          <Compact>
            <CompactItemText>敵HP</CompactItemText>
            <InputNumber style={{ width: 120 }} min={0} value={targetHp} onValueChange={setTargetHp} />
            <PrimaryOutlinedButton
              startIcon={<PlusOutlined />}
              onClick={() => {
                setEditingId(null);
                setIsAddModalOpen(true);
              }}
            >
              カード追加
            </PrimaryOutlinedButton>
          </Compact>

          {cards.map((entry, index) => (
            <CardPerformanceSummary
              key={entry.id}
              title={getCardTitle(index + 1, entry)}
              card={entry.performance}
              oneselfCardIds={entry.oneselfCardIds}
              oneselfCardOptions={selectableCardOptions}
              onOneselfCardIdsChange={(oneselfCardIds) =>
                setCards((previous) =>
                  previous.map((card) => (card.id === entry.id ? { ...card, oneselfCardIds } : card))
                )
              }
              onRemove={() => removeCard(entry.id)}
              onEdit={() => {
                setInitialValues(entry.performance);
                setEditingId(entry.id);
                setIsAddModalOpen(true);
              }}
            />
          ))}
        </FormContainer>
      </Card>
      <Card header="乱数列" style={{ width: '100%', marginTop: 12 }}>
        {!hasSequence ? null : (
          <FormContainer style={{ gap: 4, width: '100%' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 4 }}>
              <PrimaryOutlinedButton onClick={() => shiftRecordedRngValues(1)}>戻す</PrimaryOutlinedButton>
              <PrimaryOutlinedButton onClick={() => shiftRecordedRngValues(-1)}>進める</PrimaryOutlinedButton>
              <span>位置補正: {sequenceShift >= 0 ? -sequenceShift : `+${-sequenceShift}`}</span>
              <PrimaryOutlinedButton
                onClick={() => {
                  setIdentifiedRngValues(new Map());
                  setSequenceShift(0);
                }}
              >
                リセット
              </PrimaryOutlinedButton>
            </div>
            <RngSequenceTable aria-label="乱数列">
              <RngSequenceBody>
                <RngSequenceTableRow>
                  {Array.from({ length: sequenceEnd }).map((_, rngIndex) => {
                    const rngIndex1indexed = rngIndex + 1;
                    const identifiedValues = identifiedRngValues.get(rngIndex1indexed) ?? [];
                    const isDamagePosition = damageRngIndexCandidates.has(rngIndex1indexed);
                    const marker = isDamagePosition ? '！' : '-';
                    return (
                      <td
                        key={rngIndex1indexed}
                        aria-label={`乱数位置 ${rngIndex1indexed}: ${identifiedValues.length > 0 ? identifiedValues.map((value) => value.toFixed(3)).join(', ') : marker}`}
                      >
                        <RngIndex>{rngIndex1indexed}</RngIndex>
                        {identifiedValues.length > 0 ? (
                          identifiedValues.map((value, valueIndex) => (
                            <strong key={`${rngIndex}-${valueIndex}`}>{value.toFixed(3)}</strong>
                          ))
                        ) : (
                          <strong>{marker}</strong>
                        )}
                      </td>
                    );
                  })}
                </RngSequenceTableRow>
              </RngSequenceBody>
            </RngSequenceTable>
          </FormContainer>
        )}
      </Card>

      <Card header="カード順候補" style={{ width: '100%', marginTop: 12 }}>
        {sortedCardOrders.length === 0 ? null : (
          <OrderList>
            {sortedCardOrders.map(({ order, unfilledCount }, index) => {
              return (
                <CardOrderCandidate
                  key={`${order.cards.map((card) => card.id).join('-')}-${index}`}
                  index={index}
                  order={order}
                  cardDetailsById={cardDetailsById}
                  targetHp={targetHp ?? Number.MAX_SAFE_INTEGER}
                  unfilledDamagePositionCount={unfilledCount}
                  onIdentify={recordIdentifiedRngs}
                />
              );
            })}
          </OrderList>
        )}
      </Card>
      {isAddModalOpen && (
        <AddCardPerformanceModal
          open={isAddModalOpen}
          onCancel={() => {
            setIsAddModalOpen(false);
            setEditingId(null);
          }}
          onSubmit={handleCardSubmit}
          initialValues={initialValues}
        />
      )}
    </>
  );
}

function CardPerformanceSummary({
  title,
  card,
  onRemove,
  onEdit,
  oneselfCardIds = [],
  oneselfCardOptions = [],
  onOneselfCardIdsChange
}: {
  title: string;
  card: CardPerformanceInput;
  onRemove: () => void;
  onEdit: () => void;
  oneselfCardIds?: string[];
  oneselfCardOptions?: { value: string; label: string }[];
  onOneselfCardIdsChange?: (ids: string[]) => void;
}) {
  return (
    <Compact style={{ width: '100%' }}>
      <CompactItemText>
        <strong>{title}</strong>
      </CompactItemText>
      {card.card.category === 'extra' && onOneselfCardIdsChange && (
        <MultiSelect
          options={oneselfCardOptions}
          value={oneselfCardIds}
          onValueChange={(value) => onOneselfCardIdsChange(value)}
          style={{ maxWidth: 200 }}
        />
      )}
      <PrimaryOutlinedButton onClick={onEdit}>編集</PrimaryOutlinedButton>
      <PrimaryOutlinedButton onClick={onRemove}>削除</PrimaryOutlinedButton>
    </Compact>
  );
}

export default IdentifyRngPage;
