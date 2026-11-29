import { useState } from 'react';

/**
 * Shows a field's error after it loses focus invalid. From then on the error follows every change,
 * so it disappears while the user fixes it.
 */
export function useFieldErrors<Field extends string>(
  fields: readonly Field[],
  validate: (field: Field) => string | undefined,
) {
  const [shown, setShown] = useState<ReadonlySet<Field>>(new Set());

  return {
    errorFor: (field: Field) => (shown.has(field) ? validate(field) : undefined),
    onBlur: (field: Field) => {
      if (validate(field)) setShown((current) => new Set(current).add(field));
    },
    /** Shows every error and returns the first invalid field. */
    showAll: (): Field | undefined => {
      const invalid = fields.filter((field) => validate(field));
      setShown((current) => new Set([...current, ...invalid]));
      return invalid[0];
    },
  };
}
