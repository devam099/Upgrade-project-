// Push-only worker for task reminders. It caches nothing.
self.addEventListener('push', (event) => {
  let d = { title: 'Upgrade', body: 'A little step toward your goals.', url: '/dashboard' };
  try { d = { ...d, ...event.data.json() }; } catch { /* A plain-text push uses the default notification. */ }
  event.waitUntil(self.registration.showNotification(d.title, { body: d.body, data: { url: d.url }, icon: '/favicon.svg' }));
});
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(self.clients.openWindow(event.notification.data?.url || '/dashboard'));
});
