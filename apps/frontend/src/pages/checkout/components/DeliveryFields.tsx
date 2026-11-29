import { Field, type FieldProps } from '../../../design-system';
import type { CheckoutDetails } from '../../../state/checkout/types';

type DeliveryFieldsProps = {
  details: CheckoutDetails;
  errorFor: (field: keyof CheckoutDetails) => string | undefined;
  onBlur: (field: keyof CheckoutDetails) => void;
  onChange: (field: keyof CheckoutDetails, value: string) => void;
};

const fields: ReadonlyArray<{ name: keyof CheckoutDetails } & FieldProps> = [
  { name: 'email', label: 'Email', type: 'email', inputMode: 'email', autoComplete: 'email' },
  { name: 'fullName', label: 'Full name', autoComplete: 'name' },
  { name: 'phone', label: 'Phone', type: 'tel', inputMode: 'tel', autoComplete: 'tel' },
  { name: 'address', label: 'Address', autoComplete: 'street-address' },
  { name: 'city', label: 'City', autoComplete: 'address-level2' },
  { name: 'region', label: 'Department or region', autoComplete: 'address-level1' },
  {
    name: 'postalCode',
    label: 'Postal code',
    inputMode: 'numeric',
    autoComplete: 'postal-code',
  },
];

export function DeliveryFields({ details, errorFor, onBlur, onChange }: DeliveryFieldsProps) {
  return (
    <fieldset className="m-0 flex min-w-0 flex-col gap-4 border-0 p-0">
      <legend className="mb-4 p-0 text-lg font-bold">Delivery</legend>
      {fields.map(({ name, ...props }) => (
        <Field
          key={name}
          {...props}
          name={name}
          value={details[name]}
          error={errorFor(name)}
          onBlur={() => onBlur(name)}
          onChange={(event) => onChange(name, event.target.value)}
        />
      ))}
    </fieldset>
  );
}
