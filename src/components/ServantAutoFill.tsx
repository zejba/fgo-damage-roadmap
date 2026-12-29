import { Autocomplete, TextField } from '@mui/material';
import styled from 'styled-components';
import { PrimaryOutlinedButton } from './Button.tsx/PrimaryOutlinedButton';
import { FormContainer } from './FormContainer';
import { servantOptions } from '../data/servantOptions';

const CheckBoxWrapper = styled.label`
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 4px;
  * {
    cursor: pointer;
  }
`;

interface ServantAutoFillProps {
  checks: {
    value: boolean;
    onChange: (value: boolean) => void;
    label: string;
  }[];
  servantIndex: string | null;
  onChangeServantIndex: (servantIndex: string | null) => void;
  onComplete: () => void;
  annotation?: React.ReactNode;
}

export function ServantAutoFill(props: ServantAutoFillProps) {
  const handleSubmit = () => {
    if (props.servantIndex === null) return;
    props.onComplete();
  };

  return (
    <FormContainer>
      <Autocomplete
        options={servantOptions}
        getOptionLabel={(option) => option.label}
        renderInput={(params) => <TextField {...params} size="small" style={{ width: 300 }} label="サーヴァント選択" />}
        value={props.servantIndex ? servantOptions.find((option) => option.value === props.servantIndex) || null : null}
        onChange={(_event, newValue) => {
          props.onChangeServantIndex(newValue ? newValue.value : null);
        }}
      />
      {props.checks.map((check, index) => (
        <CheckBoxWrapper key={index}>
          <input type="checkbox" checked={check.value} onChange={(e) => check.onChange(e.target.checked)} />
          {check.label}
        </CheckBoxWrapper>
      ))}
      {props.checks.length > 0 && (
        <PrimaryOutlinedButton onClick={() => props.checks.forEach((check) => check.onChange(true))}>
          すべて選択
        </PrimaryOutlinedButton>
      )}
      {props.annotation}
      <PrimaryOutlinedButton onClick={handleSubmit} disabled={props.servantIndex === null}>
        入力
      </PrimaryOutlinedButton>
    </FormContainer>
  );
}
