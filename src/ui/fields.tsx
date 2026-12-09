import type { ReactNode } from 'react';

/** Field ids are stable so the plan can link to a field ("fill this in"). */
export const fieldId = (key: string) => `field-${key}`;

interface NumberFieldProps {
  id: string;
  label: string;
  value: number | null;
  onChange: (value: number | null) => void;
  help?: string;
  step?: number;
}

export function NumberField({ id, label, value, onChange, help, step = 1 }: NumberFieldProps) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        type="number"
        inputMode={step < 1 ? 'decimal' : 'numeric'}
        min={0}
        step={step}
        value={value ?? ''}
        aria-describedby={help ? `${id}-help` : undefined}
        onChange={(event) => {
          const text = event.target.value;
          const parsed = Number(text);
          onChange(text === '' || !Number.isFinite(parsed) || parsed < 0 ? null : parsed);
        }}
      />
      {help && (
        <p className="help" id={`${id}-help`}>
          {help}
        </p>
      )}
    </div>
  );
}

export interface Option<T extends string> {
  value: T;
  label: string;
}

interface SelectFieldProps<T extends string> {
  id: string;
  label: string;
  value: T | null;
  options?: readonly Option<T>[];
  groups?: readonly { label: string; options: readonly Option<T>[] }[];
  onChange: (value: T | null) => void;
  placeholder?: string;
}

export function SelectField<T extends string>({ id, label, value, options = [], groups = [], onChange, placeholder }: SelectFieldProps<T>) {
  const all = [...options, ...groups.flatMap((group) => group.options)];
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <select
        id={id}
        value={value ?? ''}
        onChange={(event) => onChange(all.find((option) => option.value === event.target.value)?.value ?? null)}
      >
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
        {groups.map((group) => (
          <optgroup key={group.label} label={group.label}>
            {group.options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
    </div>
  );
}

export function CheckField({ id, label, checked, onChange }: { id: string; label: string; checked: boolean; onChange: (checked: boolean) => void }) {
  return (
    <label className="check" htmlFor={id}>
      <input id={id} type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} />
      <span>{label}</span>
    </label>
  );
}

export function Fieldset({ number, title, children }: { number: string; title: string; children: ReactNode }) {
  return (
    <fieldset className="block">
      <legend>
        <span className="num">{number}</span>
        {title}
      </legend>
      <div className="block-body">{children}</div>
    </fieldset>
  );
}
