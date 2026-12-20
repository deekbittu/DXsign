// The standard empty state: an illustration, one sentence saying why it is empty, and a
// hint or button for the next step.
import type { ReactNode } from 'react';
import { Content, Heading, IllustratedMessage } from '@adobe/react-spectrum';

interface EmptyStateProps {
  illustration: ReactNode;
  title: string;
  /** A hint or action buttons for the next step. */
  next: ReactNode;
}

export function EmptyState({ illustration, title, next }: EmptyStateProps) {
  return (
    <IllustratedMessage>
      {illustration}
      <Heading UNSAFE_style={{ fontSize: 'var(--spectrum-global-dimension-font-size-200)' }}>
        {title}
      </Heading>
      <Content>{next}</Content>
    </IllustratedMessage>
  );
}
