const apiBaseUrl = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');

export async function endorseReel(id, { signal }) {
  if (!id) {
    throw new Error('A reel ID is required to endorse a reel.');
  }

  const response = await fetch(
    `${apiBaseUrl}/api/v2/reels/${encodeURIComponent(id)}/endorse`,
    { method: 'PATCH', signal },
  );
  const reel = await response.json();

  if (!response.ok) {
    throw new Error(reel.error || `Endorse request failed (HTTP ${response.status}).`);
  }
  if (!Number.isFinite(reel.endorsements)) {
    throw new Error('The endorse API returned an invalid response.');
  }

  return reel;
}
