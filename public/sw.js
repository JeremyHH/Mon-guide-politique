// Service worker de « Mon guide politique » : rend le site installable et consultable hors connexion.
// Pages : réseau d'abord (contenu toujours à jour), copie en cache si pas de réseau.
// Ressources (CSS, JS, images, polices) : cache d'abord, mise à jour en arrière-plan.
const VERSION = "v1";
const CACHE_PAGES = `pages-${VERSION}`;
const CACHE_RESSOURCES = `ressources-${VERSION}`;
const ACCUEIL = self.registration.scope;

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE_PAGES).then((c) => c.add(ACCUEIL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((cles) => Promise.all(cles.filter((k) => ![CACHE_PAGES, CACHE_RESSOURCES].includes(k)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

const polices = (url) => url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com";

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  const memeOrigine = url.origin === self.location.origin;
  if (!memeOrigine && !polices(url)) return;

  if (req.mode === "navigate") {
    e.respondWith(
      fetch(req)
        .then((rep) => {
          const copie = rep.clone();
          caches.open(CACHE_PAGES).then((c) => c.put(req, copie));
          return rep;
        })
        .catch(async () => (await caches.match(req)) || (await caches.match(ACCUEIL)) || Response.error()),
    );
    return;
  }

  e.respondWith(
    caches.open(CACHE_RESSOURCES).then(async (c) => {
      const enCache = await c.match(req);
      const reseau = fetch(req)
        .then((rep) => {
          if (rep.ok || rep.type === "opaque") c.put(req, rep.clone());
          return rep;
        })
        .catch(() => enCache);
      return enCache || reseau;
    }),
  );
});
