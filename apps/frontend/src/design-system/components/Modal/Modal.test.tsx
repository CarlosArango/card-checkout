import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe } from 'jest-axe';
import { useState } from 'react';
import { Button } from '../Button';
import { Modal } from './Modal';

function Page({ onClose = () => undefined }: { onClose?: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <main>
      <Button onClick={() => setOpen(true)}>Pay with credit card</Button>
      <Modal
        open={open}
        title="Card and delivery"
        onClose={() => {
          onClose();
          setOpen(false);
        }}
        footer={<Button fullWidth>Continue to summary</Button>}
      >
        <input aria-label="Card number" />
      </Modal>
    </main>
  );
}

async function openModal() {
  const user = userEvent.setup();
  const onClose = jest.fn();
  render(<Page onClose={onClose} />);
  const opener = screen.getByRole('button', { name: 'Pay with credit card' });
  await user.click(opener);
  return {
    user,
    onClose,
    opener,
    dialog: screen.getByRole('dialog', { name: 'Card and delivery' }),
  };
}

describe('Modal', () => {
  it('renders nothing while closed', () => {
    render(<Page />);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('is a modal dialog labelled by its title, with focus inside', async () => {
    const { dialog } = await openModal();
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(screen.getByRole('button', { name: 'Close' })).toHaveFocus();
  });

  it('closes on Escape and returns focus to the opener', async () => {
    const { user, onClose, opener } = await openModal();
    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(opener).toHaveFocus();
  });

  it('closes from the close button and the scrim', async () => {
    const { user, onClose } = await openModal();
    await user.click(screen.getByRole('button', { name: 'Close' }));
    await user.click(screen.getByRole('button', { name: 'Pay with credit card' }));
    const scrim = document.querySelector('[aria-hidden="true"].bg-scrim');
    expect(scrim).not.toBeNull();
    await user.click(scrim as Element);
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it('can ignore presses outside', async () => {
    const onClose = jest.fn();
    render(
      <Modal open title="Card and delivery" closeOnOutsidePress={false} onClose={onClose}>
        <p>Form</p>
      </Modal>,
    );
    const user = userEvent.setup();
    await user.click(document.querySelector('.bg-scrim')!);
    expect(onClose).not.toHaveBeenCalled();
    await user.keyboard('{Escape}');
    await user.click(screen.getByRole('button', { name: 'Close' }));
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it('keeps Tab inside the dialog', async () => {
    const { user } = await openModal();
    screen.getByRole('button', { name: 'Continue to summary' }).focus();
    await user.tab();
    expect(screen.getByRole('button', { name: 'Close' })).toHaveFocus();
  });

  it('makes the page inert while open', async () => {
    const { user } = await openModal();
    const page = screen.getByRole('main', { hidden: true }).closest('body > *');
    expect(page).toHaveAttribute('inert');
    await user.keyboard('{Escape}');
    expect(page).not.toHaveAttribute('inert');
  });

  it('is a bottom sheet on phones and a centered dialog from md, animated only with motion', async () => {
    const { dialog } = await openModal();
    expect(dialog).toHaveClass(
      'rounded-t-card',
      'md:max-w-[480px]',
      'md:rounded-card',
      'motion-safe:animate-sheet-in',
    );
  });

  it('has no axe violations while open', async () => {
    const { dialog } = await openModal();
    expect(await axe(dialog)).toHaveNoViolations();
  });
});
