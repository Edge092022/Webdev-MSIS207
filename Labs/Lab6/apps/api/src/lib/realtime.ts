import Pusher from 'pusher';

let client: Pusher | null | undefined;

function getClient(): Pusher | null {
  if (client !== undefined) return client;
  const { PUSHER_APP_ID, PUSHER_KEY, PUSHER_SECRET, PUSHER_CLUSTER } = process.env;
  client =
    PUSHER_APP_ID && PUSHER_KEY && PUSHER_SECRET && PUSHER_CLUSTER
      ? new Pusher({ appId: PUSHER_APP_ID, key: PUSHER_KEY, secret: PUSHER_SECRET, cluster: PUSHER_CLUSTER, useTLS: true })
      : null;
  return client;
}

/** Push one new post as a delta to the `posts` channel. Never fails the request. */
export async function publishInserted(doc: unknown): Promise<void> {
  const pusher = getClient();
  if (!pusher) return;
  try {
    await pusher.trigger('posts', 'inserted', doc);
  } catch (err) {
    console.error('[realtime] pusher trigger failed', err);
  }
}
