import { Question } from '../../parts/index.ts';
import type { Says } from '../contract.ts';

/** What was asked for, and would lose what was not saved. */
export type Leaving = 'close' | 'home' | 'other';

interface Props {
  readonly says: Says;
  readonly to: Leaving;
  readonly onStay: () => void;
  readonly onSave: () => void;
  readonly onLeave: () => void;
}

/** Before a file with changes is closed. Our own question: the sandbox of the frame has none of the browser. */
export function LeaveQuestion({ says, to, onStay, onSave, onLeave }: Props) {
  return (
    <Question
      title={says('leaveTitle')}
      onClose={onStay}
      answers={[
        { id: 'stay', label: says('leaveStay'), onPress: onStay },
        { id: 'leave', label: says('leaveGo'), kind: 'danger', onPress: onLeave },
        { id: 'save', label: says('saveShort'), kind: 'primary', onPress: onSave },
      ]}
    >
      <p>{says(to === 'home' ? 'leaveHome' : 'leaveFile')}</p>
    </Question>
  );
}
