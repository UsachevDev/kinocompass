// Notification clicks always open this app, never a URL from a notification payload.
self.addEventListener("notificationclick", event => {
  event.notification.close();
  event.waitUntil((async () => {
    const target = new URL("./#releases", self.registration.scope);
    const tabs = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    const open = tabs.find(tab => tab.url === target.href);
    if (open) return open.focus();
    return self.clients.openWindow(target.href);
  })());
});
