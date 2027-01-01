import { useId } from 'preact/hooks';
import type { Children, Extra, Ground } from './common.ts';
import { PartIcon, type PartIconName } from './icon.tsx';

export interface Segment<Value extends string> {
  readonly value: Value;
  /** Seen, or read out alone where there is an icon. */
  readonly label: string;
  readonly icon?: PartIconName | undefined;
  readonly isOff?: boolean | undefined;
}

interface SegmentedProps<Value extends string> {
  readonly label: string;
  readonly labelAt?: 'above' | 'hidden' | undefined;
  readonly segments: readonly Segment<Value>[];
  readonly value: Value | undefined;
  readonly onChange: (value: Value) => void;
  readonly on?: Ground | undefined;
  /** As wide as what it is in, each part alike. */
  readonly isWide?: boolean | undefined;
  /** Says more about the chosen one, below. */
  readonly hint?: Children;
}

/** One of two to five short choices, as words or as icons. */
export function SegmentedChoice<Value extends string>({
  label,
  labelAt = 'hidden',
  segments,
  value,
  onChange,
  on,
  isWide,
  hint,
}: SegmentedProps<Value>) {
  const id = useId();
  return (
    <div
      class="part-choice"
      role="radiogroup"
      aria-labelledby={id}
      aria-describedby={hint === undefined ? undefined : `${id}-hint`}
      data-ground={on}
      data-wide={isWide || undefined}
    >
      <span id={id} class={labelAt === 'hidden' ? 'part-unseen' : 'part-choice-label'}>
        {label}
      </span>
      <div class="part-track">
        {segments.map((segment) => (
          <label
            key={segment.value}
            class="part-segment"
            title={segment.icon === undefined ? undefined : segment.label}
            data-icon={segment.icon !== undefined || undefined}
          >
            <input
              type="radio"
              name={id}
              value={segment.value}
              checked={segment.value === value}
              disabled={segment.isOff === true}
              onChange={() => {
                onChange(segment.value);
              }}
            />
            <span class="part-segment-face">
              {segment.icon === undefined ? (
                segment.label
              ) : (
                <>
                  <PartIcon name={segment.icon} />
                  <span class="part-unseen">{segment.label}</span>
                </>
              )}
            </span>
          </label>
        ))}
      </div>
      {hint !== undefined && (
        <div id={`${id}-hint`} class="part-field-hint">
          {hint}
        </div>
      )}
    </div>
  );
}

export interface ColourDot<Value extends string> {
  readonly value: Value;
  /** The name of the colour. */
  readonly label: string;
  /** As it comes onto the page: a CSS colour. */
  readonly colour: string;
}

interface DotsProps<Value extends string> extends Extra {
  readonly label: string;
  /** Seen before the dots, such as "Ink". */
  readonly isLabelSeen?: boolean | undefined;
  readonly dots: readonly ColourDot<Value>[];
  readonly value: Value | undefined;
  readonly onChange: (value: Value) => void;
  readonly on?: Ground | undefined;
  /** 20 px in a bar, 30 in a sheet. Each can be pressed on 44. */
  readonly size?: 'bar' | 'sheet' | undefined;
}

/** One of a few colours. */
export function ColourDots<Value extends string>({
  label,
  isLabelSeen = false,
  dots,
  value,
  onChange,
  on,
  size = 'bar',
  ...rest
}: DotsProps<Value>) {
  const id = useId();
  return (
    <div
      {...rest}
      class="part-dots"
      role="radiogroup"
      aria-labelledby={id}
      data-ground={on}
      data-size={size}
    >
      <span id={id} class={isLabelSeen ? 'part-dots-label' : 'part-unseen'}>
        {label}
      </span>
      {dots.map((dot) => (
        <label key={dot.value} class="part-dot" title={dot.label}>
          <input
            type="radio"
            name={id}
            value={dot.value}
            checked={dot.value === value}
            aria-label={dot.label}
            onChange={() => {
              onChange(dot.value);
            }}
          />
          <span class="part-dot-face" style={{ '--dot': dot.colour }} />
        </label>
      ))}
    </div>
  );
}

interface CheckRowProps extends Extra {
  readonly label: string;
  readonly hint?: Children;
  readonly isChecked: boolean;
  readonly onChange: (isChecked: boolean) => void;
  readonly isOff?: boolean | undefined;
  readonly on?: Ground | undefined;
  /** What it asks for once it is ticked: the field of a password. */
  readonly children?: Children;
}

/** A tick with its words. All of the row can be pressed. */
export function CheckRow({
  label,
  hint,
  isChecked,
  onChange,
  isOff = false,
  on,
  children,
  ...rest
}: CheckRowProps) {
  const id = useId();
  return (
    <div class="part-check" data-ground={on} data-off={isOff || undefined}>
      <label class="part-check-row">
        <input
          {...rest}
          type="checkbox"
          checked={isChecked}
          disabled={isOff}
          aria-describedby={hint === undefined ? undefined : id}
          onChange={({ currentTarget }) => {
            onChange(currentTarget.checked);
          }}
        />
        <span class="part-box">
          <PartIcon name="check" />
        </span>
        <span class="part-check-text">
          <span class="part-check-label">{label}</span>
          {hint !== undefined && (
            <span id={id} class="part-check-hint">
              {hint}
            </span>
          )}
        </span>
      </label>
      {isChecked && children !== undefined && <div class="part-check-more">{children}</div>}
    </div>
  );
}
