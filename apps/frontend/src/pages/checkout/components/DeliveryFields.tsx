import { Field, type FieldProps } from '../../../design-system';
import type { CheckoutDetails } from '../../../state/checkout/types';

type DeliveryFieldsProps = {
  details: CheckoutDetails;
  errorFor: (field: keyof CheckoutDetails) => string | undefined;
  onBlur: (field: keyof CheckoutDetails) => void;
  onChange: (field: keyof CheckoutDetails, value: string) => void;
};

const props: Record<keyof CheckoutDetails, FieldProps> = {
  email: { label: 'Email', type: 'email', inputMode: 'email', autoComplete: 'email' },
  fullName: { label: 'Full name', autoComplete: 'name' },
  phone: {
    label: 'Phone',
    placeholder: '300 123 4567',
    type: 'tel',
    inputMode: 'tel',
    autoComplete: 'tel',
  },
  address: {
    label: 'Address',
    placeholder: 'Calle 10 # 5-20, apt 301',
    autoComplete: 'street-address',
  },
  city: { label: 'City', autoComplete: 'address-level2' },
  postalCode: {
    label: 'Postal code',
    placeholder: '6 digits',
    inputMode: 'numeric',
    autoComplete: 'postal-code',
  },
  region: { label: 'Department or region', autoComplete: 'address-level1' },
};

const groupStyles = 'm-0 flex min-w-0 flex-col gap-4 border-0 p-0';
const legendStyles = 'mb-2 p-0 text-lg font-bold';

export function DeliveryFields({ details, errorFor, onBlur, onChange }: DeliveryFieldsProps) {
  const field = (name: keyof CheckoutDetails) => (
    <Field
      {...props[name]}
      name={name}
      value={details[name]}
      error={errorFor(name)}
      onBlur={() => onBlur(name)}
      onChange={(event) => onChange(name, event.target.value)}
    />
  );

  return (
    <>
      <fieldset className={groupStyles}>
        <legend className={legendStyles}>Contact</legend>
        {field('email')}
        {field('fullName')}
        {field('phone')}
      </fieldset>
      <fieldset className={groupStyles}>
        <legend className={legendStyles}>Delivery</legend>
        {field('address')}
        <div className="grid grid-cols-2 items-start gap-3">
          {field('city')}
          {field('postalCode')}
        </div>
        {field('region')}
      </fieldset>
    </>
  );
}
