import { beforeEach, describe, expect, it, vi } from 'vitest';
import { deliverTestNotification } from '@/lib/notification-delivery.server';
const mocks = vi.hoisted(() => ({ build: vi.fn(), fetch: vi.fn() }));
vi.mock('@block65/webcrypto-web-push', () => ({ buildPushPayload: mocks.build }));
const subscription = { endpoint: 'https://push.example.test/browser', expirationTime: null, keys: { p256dh: 'public', auth: 'auth' } };
const keys = { publicKey: 'public', privateKey: 'private' };
describe('Notification test delivery', () => {
  beforeEach(() => { vi.resetAllMocks(); vi.stubGlobal('fetch', mocks.fetch); mocks.build.mockResolvedValue({ method: 'POST' }); });
  it('sends the scheduled test through web push without changing tasks', async () => {
    mocks.fetch.mockResolvedValue({ ok: true, status: 201 });
    const result = await deliverTestNotification(subscription, keys, 'scheduled');
    expect(result.status).toBe('accepted');
    expect(result.message).toContain('Check your device');
    expect(mocks.fetch).toHaveBeenCalledWith(subscription.endpoint, { method: 'POST' });
    expect(JSON.parse(mocks.build.mock.calls[0]?.[0].data ?? '{}')).toEqual({ title: 'Upgrade notification test', body: 'Your scheduled notification test is here.', url: '/settings' });
  });
  it('reports expired subscriptions instead of claiming delivery', async () => {
    mocks.fetch.mockResolvedValue({ ok: false, status: 410 });
    expect(await deliverTestNotification(subscription, keys, 'immediate')).toEqual({ status: 'failed', expired: true, message: 'This browser subscription expired. Turn reminders off and on, then try again.' });
  });
  it('reports a rejected push service request', async () => {
    mocks.fetch.mockResolvedValue({ ok: false, status: 503 });
    expect(await deliverTestNotification(subscription, keys, 'immediate')).toMatchObject({ status: 'failed', expired: false });
  });
  it('records a network failure instead of leaving the test pending', async () => {
    mocks.fetch.mockRejectedValue(new Error('network')); 
    expect(await deliverTestNotification(subscription, keys, 'scheduled')).toMatchObject({ status: 'failed', expired: false });
  });
});
