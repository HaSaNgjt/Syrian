// Professional Service Worker for Syrian Currency Converter
// Provides offline functionality and caching

const CACHE_NAME = 'syrian-currency-converter-v2.1';
const ASSETS_TO_CACHE = [
  '/',
  '/index.html',
  '/styles.css',
  '/app.js',
  '/manifest.json',
  'https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800;900&display=swap',
  'https://syrian.zone/syid/materials/logo.ai.svg'
];

// Banknote images to cache
const BANKNOTE_IMAGES = [
  'img/500.png',
  'img/200.png',
  'img/100.png',
  'img/50.png',
  'img/25.png',
  'img/10.png'
];

// Install event - cache assets
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => {
        console.log('📦 Caching app shell and assets...');
        return cache.addAll([...ASSETS_TO_CACHE, ...BANKNOTE_IMAGES]);
      })
      .then(() => {
        console.log('✅ All assets cached successfully');
        return self.skipWaiting();
      })
      .catch((error) => {
        console.error('❌ Failed to cache assets:', error);
      })
  );
});

// Activate event - clean up old caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME) {
            console.log('🗑️ Deleting old cache:', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    }).then(() => {
      console.log('🔄 Service Worker activated');
      return self.clients.claim();
    })
  );
});

// Fetch event - serve from cache or network
self.addEventListener('fetch', (event) => {
  // Skip non-GET requests and chrome-extension requests
  if (event.request.method !== 'GET' || event.request.url.startsWith('chrome-extension://')) {
    return;
  }

  event.respondWith(
    caches.match(event.request)
      .then((cachedResponse) => {
        // Return cached response if found
        if (cachedResponse) {
          console.log('📂 Serving from cache:', event.request.url);
          return cachedResponse;
        }

        // Otherwise, fetch from network
        console.log('🌐 Fetching from network:', event.request.url);
        return fetch(event.request)
          .then((networkResponse) => {
            // Don't cache if not a valid response
            if (!networkResponse || networkResponse.status !== 200 || networkResponse.type !== 'basic') {
              return networkResponse;
            }

            // Clone the response and cache it
            const responseToCache = networkResponse.clone();
            caches.open(CACHE_NAME)
              .then((cache) => {
                cache.put(event.request, responseToCache);
                console.log('💾 Cached new resource:', event.request.url);
              });

            return networkResponse;
          })
          .catch(() => {
            // If network fails and we're trying to fetch a page, return offline page
            if (event.request.headers.get('accept').includes('text/html')) {
              return caches.match('/index.html');
            }
            
            // For other requests, return a placeholder for banknote images
            if (event.request.url.includes('/img/')) {
              const value = event.request.url.split('/').pop().split('.')[0];
              return new Response(
                `<svg width="150" height="75" xmlns="http://www.w3.org/2000/svg">
                  <rect width="150" height="75" fill="#94a3b8"/>
                  <text x="50%" y="50%" text-anchor="middle" dy=".3em" fill="#1e293b" 
                        font-family="Cairo" font-weight="bold" font-size="24">
                    ${value} L.S
                  </text>
                  <text x="50%" y="70%" text-anchor="middle" fill="#475569" 
                        font-family="Cairo" font-size="10">
                    (غير متصل)
                  </text>
                </svg>`,
                {
                  headers: {
                    'Content-Type': 'image/svg+xml'
                  }
                }
              );
            }
          });
      })
  );
});

// Background sync for analytics when offline
self.addEventListener('sync', (event) => {
  if (event.tag === 'sync-analytics') {
    console.log('📊 Background sync for analytics');
    // Implement background sync logic here
  }
});

// Push notification handling
self.addEventListener('push', (event) => {
  if (!event.data) return;

  const data = event.data.json();
  const options = {
    body: data.body,
    icon: 'https://syrian.zone/syid/materials/logo.ai.svg',
    badge: 'https://syrian.zone/syid/materials/logo.ai.svg',
    vibrate: [100, 50, 100],
    data: {
      url: data.url || '/'
    },
    actions: [
      {
        action: 'open',
        title: 'فتح التطبيق'
      },
      {
        action: 'close',
        title: 'إغلاق'
      }
    ]
  };

  event.waitUntil(
    self.registration.showNotification(data.title, options)
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  if (event.action === 'open') {
    event.waitUntil(
      clients.openWindow(event.notification.data.url)
    );
  }
});