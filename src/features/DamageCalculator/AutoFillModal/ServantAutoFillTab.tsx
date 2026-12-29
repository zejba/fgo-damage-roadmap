import { useAtom } from 'jotai';
import { useSnackbar } from '../../../hooks/useSnackbarContext';
import { useAtomCallback } from 'jotai/utils';
import { useCallback } from 'react';
import { GOLD_ATK_FOU_MAX, GRAND_SERVANT_ATK_BONUS, SILVER_ATK_FOU_MAX } from '../../../data/constants';
import {
  footprintAAtom,
  footprintBAtom,
  footprintQAtom,
  hasFootPrintAtom,
  hasGoldenFouAtkAtom,
  hitCountAAtom,
  hitCountBAtom,
  hitCountEXAtom,
  hitCountNAtom,
  hitCountQAtom,
  isGrandServantAtom,
  isLv120Atom,
  npColorAtom,
  npGainAtom,
  npValueAtom,
  servantAtkAtom,
  servantAttributeAtom,
  servantClassAtom,
  servantIndexAtom,
  starRateAtom
} from '../../../store/servantParams';
import { startingBuffsAtom } from '../../../store/startingBuffs';
import { v4 } from 'uuid';
import servantData from '../../../data/servant_data';
import { ServantAutoFill } from '../../../components/ServantAutoFill';

export function ServantAutoFillTab() {
  const [servantIndex, setServantIndex] = useAtom(servantIndexAtom);
  const [isLv120, setIsLv120] = useAtom(isLv120Atom);
  const [hasGoldFou, setHasGoldFou] = useAtom(hasGoldenFouAtkAtom);
  const [hasFootprint, setHasFootprint] = useAtom(hasFootPrintAtom);
  const [isGrandServant, setIsGrandServant] = useAtom(isGrandServantAtom);

  const snackbar = useSnackbar();

  const handleSubmit = useAtomCallback(
    useCallback(
      (get, set) => {
        const servantIndex = get(servantIndexAtom);
        const isLv120 = get(isLv120Atom);
        const hasGoldFou = get(hasGoldenFouAtkAtom);
        const hasFootprint = get(hasFootPrintAtom);
        const isGrandServant = get(isGrandServantAtom);
        const servant = servantData.servants.find((s) => s.id === servantIndex);
        if (servantIndex === null || !servant) {
          return;
        }

        const atk =
          SILVER_ATK_FOU_MAX +
          (isLv120 ? Number(servant.atk120) : Number(servant.atkMax)) +
          (hasGoldFou ? GOLD_ATK_FOU_MAX : 0) +
          (isGrandServant ? GRAND_SERVANT_ATK_BONUS : 0);
        const footPrintValue = hasFootprint ? 500 : 0;

        set(servantClassAtom, servant.className);
        set(servantAttributeAtom, servant.attribute);
        set(servantAtkAtom, atk);
        set(npColorAtom, servant.noblePhantasm.card);
        set(npValueAtom, servant.noblePhantasm.value);
        set(npGainAtom, servant.npGain);
        set(starRateAtom, servant.starGen);
        set(hitCountNAtom, servant.hitCounts.np);
        set(hitCountBAtom, servant.hitCounts.buster);
        set(hitCountAAtom, servant.hitCounts.arts);
        set(hitCountQAtom, servant.hitCounts.quick);
        set(hitCountEXAtom, servant.hitCounts.extra);
        set(footprintBAtom, footPrintValue);
        set(footprintAAtom, footPrintValue);
        set(footprintQAtom, footPrintValue);
        set(
          startingBuffsAtom,
          servant.classPassive.map((buff) => ({
            id: v4(),
            name: 'クラススキル',
            type: buff.type,
            amount: buff.value,
            turn: buff.turn,
            count: buff.count
          }))
        );

        snackbar.success(`${servant.name}の情報を入力しました`);
      },
      [snackbar]
    )
  );

  return (
    <ServantAutoFill
      checks={[
        { value: isLv120, onChange: setIsLv120, label: 'Lv120' },
        { value: hasGoldFou, onChange: setHasGoldFou, label: '金フォウ' },
        { value: hasFootprint, onChange: setHasFootprint, label: '足跡' },
        { value: isGrandServant, onChange: setIsGrandServant, label: 'グランド' }
      ]}
      servantIndex={servantIndex}
      onChangeServantIndex={setServantIndex}
      onComplete={handleSubmit}
      annotation={<div>※ ATK銀フォウ込みで入力されます</div>}
    />
  );
}
