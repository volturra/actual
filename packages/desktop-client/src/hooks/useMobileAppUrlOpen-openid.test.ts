import { renderHook } from '@testing-library/react';

import { startMobileOpenIdSignIn } from '#components/manager/subscribe/mobileOpenIdSignIn';

import { useMobileAppUrlOpen } from './useMobileAppUrlOpen';

const mocks = vi.hoisted(() => ({
  navigate: vi.fn(),
  onUrlOpen: null as ((event: { url: string }) => void) | null,
}));

vi.mock('@actual-app/core/shared/platform', () => ({
  isNativeMobileApp: true,
  isAndroid: false,
}));

vi.mock('@capacitor/app', () => ({
  App: {
    addListener: (_: string, listener: (event: { url: string }) => void) => {
      mocks.onUrlOpen = listener;
      return Promise.resolve({ remove: () => undefined });
    },
  },
}));

vi.mock('./useNavigate', () => ({ useNavigate: () => mocks.navigate }));

vi.mock('#redux', () => ({ useStore: () => ({}) }));

function openUrl(url: string) {
  renderHook(() => useMobileAppUrlOpen());
  mocks.onUrlOpen?.({ url });
}

describe('useMobileAppUrlOpen OpenID callbacks', () => {
  beforeEach(() => {
    localStorage.clear();
    mocks.navigate.mockReset();
    mocks.onUrlOpen = null;
  });

  it('ignores a callback link without a sign-in key', () => {
    startMobileOpenIdSignIn();
    openUrl('actualbudget://localhost/openid-cb?token=attacker');
    expect(mocks.navigate).not.toHaveBeenCalled();
  });

  it('ignores a callback link with a key the app did not issue', () => {
    startMobileOpenIdSignIn();
    openUrl(
      'actualbudget://localhost/00000000-0000-4000-8000-000000000000/openid-cb?token=attacker',
    );
    expect(mocks.navigate).not.toHaveBeenCalled();
  });

  it('finishes the sign-in the app started, once', () => {
    const returnUrl = startMobileOpenIdSignIn();
    openUrl(`${returnUrl}/openid-cb?token=mine`);
    openUrl(`${returnUrl}/openid-cb?token=mine`);
    expect(mocks.navigate).toHaveBeenCalledTimes(1);
    expect(mocks.navigate).toHaveBeenCalledWith('/openid-cb?token=mine');
  });
});
