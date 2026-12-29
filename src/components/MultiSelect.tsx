import React from 'react';
import styled from 'styled-components';

const StyledSelect = styled.select`
  border-radius: 6px;
  border: 1px solid black;
  background-color: white;
  color: black;
  cursor: pointer;
`;

export interface MultiSelectProps<T extends string>
  extends Omit<React.SelectHTMLAttributes<HTMLSelectElement>, 'value' | 'children' | 'multiple' | 'onChange'> {
  onValueChange?: (value: T[]) => void;
  value: T[];
  options: { value: NonNullable<T>; label: string }[];
  placeholder?: string;
  emptyOptionLabel?: string;
}

export function MultiSelect<T extends string>(props: MultiSelectProps<T>) {
  const { onValueChange, value, options, emptyOptionLabel, style, placeholder, ...rest } = props;
  const selectRef = React.useRef<HTMLSelectElement>(null);
  const handleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const selectedValue = e.target.value as T;
    if (e.target.value) {
      const newValue = value.includes(selectedValue)
        ? value.filter((v) => v !== selectedValue)
        : [...value, selectedValue];
      onValueChange?.(newValue);
    }
  };
  const valueSet = new Set(value);
  return (
    <StyledSelect {...rest} onChange={handleChange} style={style} value={''} ref={selectRef}>
      <option value="" hidden disabled style={{ display: 'none' }}>
        {options
          .filter((option) => valueSet.has(option.value))
          .map((option) => option.label)
          .join(', ') || placeholder}
      </option>
      {options.length === 0 && (
        <option value="NO_OPTIONS" disabled>
          {emptyOptionLabel ?? 'No options'}
        </option>
      )}
      {options?.map((option) => {
        if (option.value === '') {
          throw new Error('Option value cannot be an empty string');
        }
        return (
          <option key={option.value} value={option.value}>
            {valueSet.has(option.value) ? '☑ ' : '☐ '}
            {option.label}
          </option>
        );
      })}
    </StyledSelect>
  );
}
