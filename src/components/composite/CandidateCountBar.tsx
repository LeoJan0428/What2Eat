import React from 'react';
import { spacing } from '../../theme';
import { CANDIDATE_COUNT_PRESETS } from '../../types/room.dto';
import { AppBox, AppChip, AppText } from '../primitives';

export interface CandidateCountBarProps {
  label?: string;
  value: number;
  poolSize?: number;
  disabled?: boolean;
  onChange: (count: number) => void;
}

export function CandidateCountBar({
  label = '候選家數：',
  value,
  poolSize,
  disabled = false,
  onChange,
}: CandidateCountBarProps): React.ReactElement {
  return (
    <AppBox row wrap align="center" gap={spacing.xs}>
      <AppText variant="label" tone="muted" weight="bold">
        {label}
      </AppText>
      {CANDIDATE_COUNT_PRESETS.map((count) => {
        const chipLabel =
          count === 20
            ? poolSize && poolSize > 0
              ? `全部 (${poolSize})`
              : '全部 (20)'
            : `${count} 家`;
        return (
          <AppChip
            key={count}
            label={chipLabel}
            tone="slate"
            selected={value === count}
            disabled={disabled}
            onPress={() => onChange(count)}
          />
        );
      })}
    </AppBox>
  );
}
