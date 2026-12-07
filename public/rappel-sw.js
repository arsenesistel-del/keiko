// Le rappel du soir, reçu par le service worker de Keiko (le serveur envoie un push vide).
self.addEventListener('push', (e) => {
  e.waitUntil(
    self.registration.showNotification('稽古 Keiko', {
      body: 'Le 稽古 du jour t’attend : dix minutes, et l’anneau est bouclé.',
      icon: 'icon-192.png',
      badge: 'icon-192.png',
      tag: 'rappel-du-soir',
      lang: 'fr',
      data: { url: './#/keiko' },
    }),
  );
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = new URL(e.notification.data?.url ?? './', self.registration.scope).href;
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((fenetres) => {
      const ouverte = fenetres.find((f) => f.url.startsWith(self.registration.scope));
      if (ouverte) return ouverte.focus().then((f) => f.navigate(url));
      return self.clients.openWindow(url);
    }),
  );
});
