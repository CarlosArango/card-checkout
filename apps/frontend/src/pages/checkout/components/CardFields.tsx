import { CardBrandLogo, ChipGroup, Field } from '../../../design-system';
import { formatCardNumber, formatExpiry, onlyDigits } from '../../../domain/cardFormat';
import { detectBrand } from '../../../domain/detectBrand';
import { INSTALLMENTS } from '../../../state/checkout/checkoutSlice';
import { type CardValues, cvcLength } from '../validation/card';

type CardFieldsProps = {
  card: CardValues;
  installments: number;
  errorFor: (field: keyof CardValues) => string | undefined;
  onBlur: (field: keyof CardValues) => void;
  onChange: (field: keyof CardValues, value: string) => void;
  onInstallments: (value: number) => void;
};

const installmentOptions = INSTALLMENTS.map((value) => ({
  value: String(value),
  label: String(value),
}));

const cvcHint = (number: string) =>
  cvcLength(number) === 4 ? '4 digits on the front' : '3 digits on the back';

export function CardFields({
  card,
  installments,
  errorFor,
  onBlur,
  onChange,
  onInstallments,
}: CardFieldsProps) {
  const field = (name: keyof CardValues, format: (text: string) => string = (text) => text) => ({
    name,
    value: card[name],
    error: errorFor(name),
    onBlur: () => onBlur(name),
    onChange: (event: { target: { value: string } }) => onChange(name, format(event.target.value)),
  });

  return (
    <fieldset className="m-0 flex min-w-0 flex-col gap-4 border-0 p-0">
      <legend className="mb-2 p-0 text-lg font-bold">Card</legend>
      <p className="m-0 text-sm text-muted">Your card number and CVC never reach our servers.</p>
      <Field
        label="Card number"
        placeholder="1234 1234 1234 1234"
        autoComplete="cc-number"
        inputMode="numeric"
        trailing={<CardBrandLogo brand={detectBrand(onlyDigits(card.number))} />}
        {...field('number', formatCardNumber)}
      />
      <div className="grid grid-cols-2 items-start gap-3">
        <Field
          label="Expiry"
          placeholder="MM/YY"
          autoComplete="cc-exp"
          inputMode="numeric"
          {...field('expiry', formatExpiry)}
        />
        <Field
          label="CVC"
          hint={cvcHint(card.number)}
          autoComplete="cc-csc"
          inputMode="numeric"
          maxLength={cvcLength(card.number)}
          {...field('cvc', onlyDigits)}
        />
      </div>
      <Field label="Name on card" autoComplete="cc-name" {...field('holder')} />
      <ChipGroup
        label="Installments"
        hint="Choose 1 to pay everything at once"
        options={installmentOptions}
        value={String(installments)}
        onChange={(value) => onInstallments(Number(value))}
      />
    </fieldset>
  );
}
