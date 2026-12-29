import { useSetAtom } from 'jotai';
import { useCallback } from 'react';
import { addBuffsAtom } from '../../store/startingBuffs';
import { templateBuffs } from '../../data/templateBuffs';
import { AddTemplateBuffsButton as AddTemplateBuffsButtonComponent } from '../../components/AddTemplateBuffsButton';

function AddTemplateBuffsButton() {
  const addEffect = useSetAtom(addBuffsAtom);

  const handleSelect = useCallback(
    (value: string) => {
      const buff = templateBuffs.find((buff) => buff.name === value);
      if (buff) addEffect([buff]);
    },
    [addEffect]
  );

  return <AddTemplateBuffsButtonComponent onSelect={handleSelect} />;
}

export default AddTemplateBuffsButton;
