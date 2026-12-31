import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, cleanup } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NotificationTestFlow } from '@/components/app/notification-test-flow';
const mocks = vi.hoisted(() => ({ request: vi.fn(), read: vi.fn(), subscription: vi.fn() }));
vi.mock('@tanstack/react-start', () => ({ useServerFn: (fn: unknown) => fn }));
vi.mock('@/lib/notification-tests.functions', () => ({ requestNotificationTest: mocks.request, getNotificationTests: mocks.read }));
function show(reminders: boolean) { render(<QueryClientProvider client={new QueryClient({defaultOptions:{queries:{retry:false}}})}><NotificationTestFlow reminders={reminders}/></QueryClientProvider>); }
describe('Notification test flow', () => {
  beforeEach(() => { vi.resetAllMocks(); mocks.read.mockResolvedValue([]); mocks.request.mockResolvedValue({ id: 'test' }); mocks.subscription.mockResolvedValue({ endpoint: 'https://push.example.test/browser' }); vi.stubGlobal('Notification', { permission: 'granted' }); Object.defineProperty(navigator, 'serviceWorker', {configurable:true,value:{getRegistration:vi.fn().mockResolvedValue({pushManager:{getSubscription:mocks.subscription}})}}); });
  afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
  it('requires enabled reminders before requesting a test', async () => {
    show(false);
    await screen.findByText('Allowed');
    expect(screen.getByRole('button',{name:'Send test now'})).toBeDisabled();
    expect(screen.getByRole('button',{name:'Queue scheduled test'})).toBeDisabled();
    expect(mocks.request).not.toHaveBeenCalled();
  });
  it('queues this browser for the hourly schedule and shows saved status', async () => {
    show(true);
    await screen.findByText('Allowed');
    mocks.read.mockResolvedValue([{id:'test',mode:'scheduled',status:'pending',created_at:'2026-12-10T03:28:00Z',message:null}]);
    fireEvent.click(screen.getByRole('button',{name:'Queue scheduled test'}));
    await waitFor(() => expect(mocks.request).toHaveBeenCalledWith({data:{mode:'scheduled',endpoint:'https://push.example.test/browser'}}));
    await screen.findByText('Queued for the next hourly run');
  });
  it('shows a useful error when permission is blocked', async () => {
    vi.stubGlobal('Notification',{permission:'denied'});
    show(true);
    await screen.findByText('Blocked in browser settings');
    fireEvent.click(screen.getByRole('button',{name:'Send test now'}));
    expect(await screen.findByRole('alert')).toHaveTextContent('Allow notifications');
    expect(mocks.request).not.toHaveBeenCalled();
  });
});
