import { auth } from './firebase.js';

const apiBaseUrl = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');

export async function getEvidenceReels({ signal } = {}) {
  const response = await fetch(`${apiBaseUrl}/api/v2/reels`, { signal });
  const reels = await response.json();

  if (!response.ok) {
    throw new Error(reels?.error || `Could not load evidence clips (HTTP ${response.status}).`);
  }
  if (!Array.isArray(reels) || reels.some((reel) => !reel?._id || typeof reel.title !== 'string')) {
    throw new Error('The evidence API returned an invalid response.');
  }

  return reels;
}

// Endpoint read-only cho agent (HW2-01, rate limit 100 req/phút).
export async function getBanTimeline(id, { signal } = {}) {
  const response = await fetch(`${apiBaseUrl}/api/v2/reels/${encodeURIComponent(id)}/ban-timeline`, {
    signal,
  });
  const result = await response.json();

  if (!response.ok) {
    throw new Error(result?.error || `Could not load the ban timeline (HTTP ${response.status}).`);
  }
  if (!Array.isArray(result?.timeline)) {
    throw new Error('The ban timeline API returned an invalid response.');
  }

  return result;
}

async function authenticatedRequest(path, options, fallbackMessage) {
  const user = auth?.currentUser;
  if (!user) {
    throw new Error('Sign in with Google to use this feature.');
  }

  const token = await user.getIdToken();
  const response = await fetch(`${apiBaseUrl}${path}`, {
    ...options,
    headers: {
      ...options.headers,
      Authorization: `Bearer ${token}`,
    },
  });
  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.error || `${fallbackMessage} (HTTP ${response.status}).`);
  }

  return result;
}

export async function endorseReel(id, { signal } = {}) {
  if (!id) {
    throw new Error('A reel ID is required to endorse a reel.');
  }

  const reel = await authenticatedRequest(
    `/api/v2/reels/${encodeURIComponent(id)}/endorse`,
    { method: 'PATCH', signal },
    'Endorse request failed',
  );
  if (!Number.isFinite(reel.endorsements)) {
    throw new Error('The endorse API returned an invalid response.');
  }

  return reel;
}

// Ký appeal (HW1-08 → POST /signatures, rules 13.3). 409 là kết quả hợp lệ "đã ký", không phải lỗi:
// trả { alreadySigned, reel } để UI luôn cập nhật số đếm từ server.
export async function signAppeal(id, { signal } = {}) {
  if (!id) {
    throw new Error('A reel ID is required to sign an appeal.');
  }

  const user = auth?.currentUser;
  if (!user) {
    const error = new Error('Sign in with Google to sign this appeal.');
    error.code = 'AUTH_REQUIRED';
    throw error;
  }

  const token = await user.getIdToken();
  const response = await fetch(`${apiBaseUrl}/api/v2/reels/${encodeURIComponent(id)}/signatures`, {
    method: 'POST',
    signal,
    headers: { Authorization: `Bearer ${token}` },
  });
  const result = await response.json();

  if (response.status === 409) {
    return { alreadySigned: true, reel: result.reel ?? null };
  }
  if (!response.ok) {
    throw new Error(result.error || `Sign appeal request failed (HTTP ${response.status}).`);
  }
  if (!Number.isFinite(result?.endorsements)) {
    throw new Error('The signature API returned an invalid response.');
  }

  return { alreadySigned: false, reel: result };
}

export async function getRoomMessages(roomId, { signal } = {}) {
  if (!roomId) {
    throw new Error('A room ID is required to load messages.');
  }

  const messages = await authenticatedRequest(
    `/api/v2/rooms/${encodeURIComponent(roomId)}/messages`,
    { method: 'GET', signal },
    'Could not load messages',
  );
  if (!Array.isArray(messages) || messages.some((message) => !message?._id)) {
    throw new Error('The messages API returned an invalid response.');
  }

  return messages;
}

export async function sendRoomMessage(roomId, text) {
  if (!roomId) {
    throw new Error('A room ID is required to send a message.');
  }
  if (typeof text !== 'string' || !text.trim()) {
    throw new Error('Message text is required.');
  }

  const message = await authenticatedRequest(
    `/api/v2/rooms/${encodeURIComponent(roomId)}/messages`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: text.trim() }),
    },
    'Could not send message',
  );
  if (!message?._id) {
    throw new Error('The message API returned an invalid response.');
  }

  return message;
}
