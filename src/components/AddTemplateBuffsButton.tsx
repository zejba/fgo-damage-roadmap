import { templateBuffs } from '../data/templateBuffs';
import { SelectMenu } from './SelectMenu';

const items = [
  ...Object.values(templateBuffs).map((skill) => ({
    label: skill.name,
    value: skill.name
  }))
];

interface AddTemplateBuffsButtonProps {
  onSelect: (value: string) => void;
}

export function AddTemplateBuffsButton({ onSelect }: AddTemplateBuffsButtonProps) {
  return <SelectMenu options={items} placeholder="テンプレ" onSelect={onSelect} />;
}
