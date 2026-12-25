/* 브라우저 알림을 누르면 열려 있는 LEO LEARNING 탭으로 간다 */
self.addEventListener('notificationclick', e => { e.notification.close(); e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(a => a[0] ? a[0].focus() : clients.openWindow('./#learn'))); });
