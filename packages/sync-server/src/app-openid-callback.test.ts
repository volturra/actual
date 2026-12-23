import request from 'supertest';

import type * as OpenId from './accounts/openid';

const finalize = vi.hoisted(() => vi.fn());

vi.mock('./accounts/openid', async importOriginal => ({
  ...(await importOriginal<typeof OpenId>()),
  loginWithOpenIdFinalize: finalize,
}));

const { handlers: app } = await import('./app-openid');

beforeEach(() => {
  finalize.mockReset().mockResolvedValue({ error: 'invalid-or-expired-state' });
});

it('passes the callback no client address to match when it comes over loopback', async () => {
  // supertest connects from 127.0.0.1, which a same-host proxy would share
  // with every client.
  const res = await request(app).get('/callback?state=s&code=c');

  expect(res.statusCode).toBe(400);
  expect(finalize).toHaveBeenCalledWith(
    expect.objectContaining({ state: 's', code: 'c' }),
    undefined,
  );
});

it('passes the forwarded client address from a trusted proxy', async () => {
  app.set('trust proxy', 'loopback');
  try {
    await request(app)
      .get('/callback?state=s&code=c')
      .set('X-Forwarded-For', '203.0.113.7');
  } finally {
    app.set('trust proxy', false);
  }

  expect(finalize).toHaveBeenCalledWith(expect.anything(), '203.0.113.7');
});
