// Importé par le service worker généré par vite-plugin-pwa (voir vite.config.ts).
// Les notifications web affichées via le service worker (seule méthode qui marche sur Android)
// ne peuvent pas porter de callback : au clic, on réveille l'app et on lui dit laquelle a été touchée.
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const tag = event.notification.tag || '';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      const client = list.find((c) => c.url.includes('/Haven-Space/'));
      if (client) {
        client.postMessage({ type: 'hs-notif-click', tag });
        return client.focus();
      }
      return self.clients.openWindow('/Haven-Space/');
    })
  );
});
