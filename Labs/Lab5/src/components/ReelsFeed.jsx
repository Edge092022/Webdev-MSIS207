import { useCallback, useEffect, useRef, useState } from 'react';
import { useAppDispatch, useAppState } from '../context/AppProvider.jsx';
import ReelCard from './ReelCard.jsx';
import '../styles/Reels.css';

export default function ReelsFeed() {
  const { evidenceList } = useAppState();
  const dispatch = useAppDispatch();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const activeVideoRef = useRef(null);

  const requestPlayback = useCallback((video) => {
    if (activeVideoRef.current && activeVideoRef.current !== video) {
      activeVideoRef.current.pause();
    }
    activeVideoRef.current = video;
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const apiBaseUrl = import.meta.env.VITE_API_URL || '';

    async function loadReels() {
      try {
        const response = await fetch(`${apiBaseUrl}/api/v2/reels`, {
          signal: controller.signal,
        });
        if (!response.ok) {
          throw new Error(`Could not load reels (HTTP ${response.status}).`);
        }

        const reels = await response.json();
        if (!Array.isArray(reels)) {
          throw new Error('The reels API returned an invalid response.');
        }

        dispatch({ type: 'SET_EVIDENCE_LIST', payload: reels });
        setError('');
      } catch (loadError) {
        if (loadError.name !== 'AbortError') {
          setError(loadError.message || 'Could not load reels.');
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadReels();
    return () => {
      controller.abort();
      activeVideoRef.current?.pause();
      activeVideoRef.current = null;
    };
  }, [dispatch]);

  return (
    <section className="reels-feed" aria-label="Reels feed">
      {loading && <p className="reels-feed__status" role="status">Loading reels…</p>}
      {error && <p className="reels-feed__status" role="alert">{error}</p>}
      {!loading && !error && evidenceList.length === 0 && (
        <p className="reels-feed__status">No reels available.</p>
      )}
      {!error &&
        evidenceList.map((reel) => (
          <ReelCard key={reel._id} reel={reel} onRequestPlay={requestPlayback} />
        ))}
    </section>
  );
}
