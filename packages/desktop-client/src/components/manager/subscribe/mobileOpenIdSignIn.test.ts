import {
  acceptMobileOpenIdCallback,
  startMobileOpenIdSignIn,
} from './mobileOpenIdSignIn';

function keyOf(returnUrl: string) {
  return returnUrl.replace('actualbudget://localhost/', '');
}

describe('mobile OpenID sign-in', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('accepts the answer to a sign-in this app started, once', () => {
    const returnUrl = startMobileOpenIdSignIn(1000);
    expect(returnUrl).toMatch(/^actualbudget:\/\/localhost\/[0-9a-f-]{36}$/);
    const path = `/${keyOf(returnUrl)}/openid-cb`;

    expect(
      acceptMobileOpenIdCallback('localhost', path, '?token=abc', 2000),
    ).toBe('/openid-cb?token=abc');
    expect(
      acceptMobileOpenIdCallback('localhost', path, '?token=abc', 2000),
    ).toBeNull();
  });

  it('ignores a callback link this app did not ask for', () => {
    startMobileOpenIdSignIn(1000);

    for (const path of [
      '/openid-cb',
      '/00000000-0000-4000-8000-000000000000/openid-cb',
      '/not-a-key/openid-cb',
    ]) {
      expect(
        acceptMobileOpenIdCallback('localhost', path, '?token=evil', 2000),
      ).toBeNull();
    }
  });

  it('ignores the right key on another host', () => {
    const key = keyOf(startMobileOpenIdSignIn(1000));
    expect(
      acceptMobileOpenIdCallback('evil', `/${key}/openid-cb`, '?token=x', 2000),
    ).toBeNull();
  });

  it('ignores an answer that comes too late', () => {
    const key = keyOf(startMobileOpenIdSignIn(0));
    expect(
      acceptMobileOpenIdCallback(
        'localhost',
        `/${key}/openid-cb`,
        '?token=abc',
        11 * 60 * 1000,
      ),
    ).toBeNull();
  });

  it('accepts the answer to either of two sign-ins started in a row', () => {
    const first = keyOf(startMobileOpenIdSignIn(1000));
    const second = keyOf(startMobileOpenIdSignIn(1001));

    expect(
      acceptMobileOpenIdCallback('localhost', `/${first}/openid-cb`, '', 2000),
    ).toBe('/openid-cb');
    expect(
      acceptMobileOpenIdCallback('localhost', `/${second}/openid-cb`, '', 2000),
    ).toBe('/openid-cb');
  });
});
