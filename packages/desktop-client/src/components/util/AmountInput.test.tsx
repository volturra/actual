import type { ReactElement } from 'react';

import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import {
  configureTestAppStore,
  createTestQueryClient,
  TestProviders,
} from '#mocks';
import { mergeSyncedPrefs } from '#prefs/prefsSlice';

import { AmountInput } from './AmountInput';

// The fork's useFormat reads its prefs from the store
function renderWithStore(element: ReactElement) {
  const queryClient = createTestQueryClient();
  const store = configureTestAppStore({ queryClient });
  return render(
    <TestProviders queryClient={queryClient} store={store}>
      {element}
    </TestProviders>,
  );
}

describe('AmountInput', () => {
  it('keeps a hidden fraction until the text is edited', () => {
    const onUpdate = vi.fn();
    const queryClient = createTestQueryClient();
    const store = configureTestAppStore({ queryClient });
    store.dispatch(
      mergeSyncedPrefs({ defaultCurrencyCode: 'JPY', hideFraction: 'true' }),
    );
    render(
      <TestProviders queryClient={queryClient} store={store}>
        <AmountInput value={150050} onUpdate={onUpdate} />
      </TestProviders>,
    );
    const input = screen.getByRole('textbox');

    fireEvent.focus(input);
    fireEvent.keyUp(input, { key: 'Enter' });
    fireEvent.blur(input);
    fireEvent.click(screen.getByRole('button', { name: 'Make negative' }));
    // Clearing and retyping the rounded text is an edit
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: '' } });
    fireEvent.change(input, { target: { value: '1,501' } });
    fireEvent.blur(input);

    expect(onUpdate.mock.calls).toEqual([
      [150050],
      [150050],
      [-150050],
      [-150100],
    ]);
  });

  it.each([
    // The sign button applies to the whole sum
    { typed: '50+25', negative: -7500, positive: 7500 },
    { typed: '=50+25', negative: -7500, positive: 7500 },
    { typed: '10-15', negative: 500, positive: -500 },
    // A typed sign is used instead of the button's
    { typed: '-50', negative: -5000, positive: -5000 },
    { typed: '=-50', negative: -5000, positive: -5000 },
    { typed: '\u221250', negative: -5000, positive: -5000 },
    { typed: 'USD-50', negative: -5000, positive: -5000 },
    { typed: '\u200E-50', negative: -5000, positive: -5000 },
    { typed: '\u200E+50', negative: 5000, positive: 5000 },
    { typed: '-50+20', negative: -3000, positive: -3000 },
    { typed: '-(10+5)+3', negative: -1200, positive: -1200 },
    { typed: '+50', negative: 5000, positive: 5000 },
    { typed: '+50-20', negative: 3000, positive: 3000 },
  ])('reads $typed with either sign', ({ typed, negative, positive }) => {
    const enter = (zeroSign: '-' | '+') => {
      const onUpdate = vi.fn();
      const { unmount } = renderWithStore(
        <AmountInput value={0} zeroSign={zeroSign} onUpdate={onUpdate} />,
      );
      const input = screen.getByRole('textbox');
      fireEvent.focus(input);
      fireEvent.change(input, { target: { value: typed } });
      fireEvent.blur(input);
      unmount();
      return onUpdate.mock.calls;
    };

    expect(enter('-')).toEqual([[negative]]);
    expect(enter('+')).toEqual([[positive]]);
  });

  it.each(['50', '-50', '50-100', '+50-100'])(
    'keeps a fixed sign when %s is typed',
    typed => {
      const onUpdate = vi.fn();
      renderWithStore(<AmountInput value={0} sign="+" onUpdate={onUpdate} />);
      const input = screen.getByRole('textbox');

      fireEvent.focus(input);
      fireEvent.change(input, { target: { value: typed } });
      fireEvent.blur(input);

      expect(onUpdate.mock.calls).toEqual([[5000]]);
    },
  );
});
