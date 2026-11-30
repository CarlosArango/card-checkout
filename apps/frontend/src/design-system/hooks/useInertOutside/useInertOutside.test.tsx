import { render } from '@testing-library/react';
import { useRef } from 'react';
import { createPortal } from 'react-dom';
import { useInertOutside } from './useInertOutside';

function Layer({ active }: { active: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useInertOutside(ref, active);
  return createPortal(<div ref={ref}>Layer</div>, document.body);
}

describe('useInertOutside', () => {
  it('makes the rest of the page inert while active and restores it after', () => {
    const page = document.createElement('main');
    const alreadyInert = document.createElement('aside');
    alreadyInert.setAttribute('inert', '');
    document.body.append(page, alreadyInert);

    const { rerender, getByText } = render(<Layer active />);
    expect(page).toHaveAttribute('inert');
    expect(getByText('Layer').closest('[inert]')).toBeNull();

    rerender(<Layer active={false} />);
    expect(page).not.toHaveAttribute('inert');
    expect(alreadyInert).toHaveAttribute('inert');

    page.remove();
    alreadyInert.remove();
  });
});
