import type { Page } from '@playwright/test';

export const POSTS = [
  {
    _id: 'p2',
    authorUid: 'uid-2',
    username: 'tanvuu',
    caption: 'Handcam POV, vòng 2',
    mediaUrl: 'https://cdn.example.com/p2.png',
    createdAt: '2026-12-11T10:05:00.000Z',
  },
  {
    _id: 'p1',
    authorUid: 'uid-1',
    username: 'himass',
    caption: 'Bằng chứng vòng 1',
    mediaUrl: 'https://cdn.example.com/p1.png',
    createdAt: '2026-12-11T10:00:00.000Z',
  },
];

// 1x1 transparent PNG so <img> elements load without a network.
const PIXEL = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
  'base64',
);

/** Mock every network dependency of the page: the posts API, media CDN and Google auth. */
export async function mockBackend(page: Page, posts: unknown = POSTS): Promise<void> {
  await page.route('**/api/v2/posts', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(posts) }),
  );
  await page.route('https://cdn.example.com/**', (route) =>
    route.fulfill({ status: 200, contentType: 'image/png', body: PIXEL }),
  );
  await page.route(/google(apis)?\.com|firebaseapp\.com|gstatic\.com/, (route) => route.abort());
}
