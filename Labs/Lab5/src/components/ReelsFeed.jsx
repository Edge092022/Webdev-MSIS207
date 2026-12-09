import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useAppDispatch, useAppState } from '../context/AppProvider.jsx';
import ReelCard from './ReelCard.jsx';
import '../styles/Reels.css';

const ALL = 'all';

// Danh sách giá trị duy nhất, sắp xếp, lấy từ dữ liệu (không hardcode tên người chơi).
function uniqueSorted(list, field) {
  return [...new Set(list.map((item) => item[field]).filter(Boolean))].sort((a, b) =>
    a.localeCompare(b),
  );
}

export default function ReelsFeed() {
  const { evidenceList, reelFilter } = useAppState();
  const dispatch = useAppDispatch();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const feedRef = useRef(null);
  const activeVideoRef = useRef(null);

  const requestPlayback = useCallback((video) => {
    if (activeVideoRef.current && activeVideoRef.current !== video) {
      activeVideoRef.current.pause();
    }
    activeVideoRef.current = video;
  }, []);

  // Effect duy nhất: đồng bộ với hệ thống ngoài (fetch có AbortController). Không lọc ở đây.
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

  // Derived state: tính trong render (rules 3.4), không useEffect + setState.
  const playerOptions = useMemo(() => uniqueSorted(evidenceList, 'playerTag'), [evidenceList]);
  const stageOptions = useMemo(() => uniqueSorted(evidenceList, 'stage'), [evidenceList]);
  const visibleReels = useMemo(
    () =>
      evidenceList.filter(
        (reel) =>
          (reelFilter.playerTag === ALL || reel.playerTag === reelFilter.playerTag) &&
          (reelFilter.stage === ALL || reel.stage === reelFilter.stage),
      ),
    [evidenceList, reelFilter],
  );
  const isFiltered = reelFilter.playerTag !== ALL || reelFilter.stage !== ALL;

  // Event handler (không phải effect): đổi filter thì đưa feed về reel đầu.
  const applyFilter = (patch) => {
    dispatch({ type: 'SET_REEL_FILTER', payload: patch });
    feedRef.current?.scrollTo({ top: 0 });
  };

  const clearFilters = () => {
    dispatch({ type: 'RESET_REEL_FILTER' });
    feedRef.current?.scrollTo({ top: 0 });
  };

  return (
    <>
      <section ref={feedRef} className="reels-feed" aria-label="Reels feed">
        {loading && <p className="reels-feed__status" role="status">Loading reels…</p>}
        {error && <p className="reels-feed__status" role="alert">{error}</p>}
        {!loading && !error && evidenceList.length === 0 && (
          <p className="reels-feed__status">No reels available.</p>
        )}
        {!loading && !error && evidenceList.length > 0 && visibleReels.length === 0 && (
          <div className="reels-feed__status" role="status">
            <p>No reels match these filters.</p>
            <button type="button" onClick={clearFilters}>
              Clear filters
            </button>
          </div>
        )}
        {!error &&
          visibleReels.map((reel) => (
            <ReelCard key={reel._id} reel={reel} onRequestPlay={requestPlayback} />
          ))}
      </section>

      {evidenceList.length > 0 && (
        <div className="reels-filter" role="group" aria-label="Filter reels">
          <div className="reels-filter__players" role="group" aria-label="Player">
            {[ALL, ...playerOptions].map((tag) => (
              <button
                key={tag}
                type="button"
                aria-pressed={reelFilter.playerTag === tag}
                onClick={() => applyFilter({ playerTag: tag })}
              >
                {tag === ALL ? 'All players' : tag}
              </button>
            ))}
          </div>
          <label className="reels-filter__stage">
            <span>Stage</span>
            <select
              value={reelFilter.stage}
              onChange={(event) => applyFilter({ stage: event.target.value })}
            >
              <option value={ALL}>All stages</option>
              {stageOptions.map((stage) => (
                <option key={stage} value={stage}>
                  {stage}
                </option>
              ))}
            </select>
          </label>
          <p className="reels-filter__count" aria-live="polite">
            {visibleReels.length}/{evidenceList.length}
            {isFiltered ? ' shown' : ''}
          </p>
        </div>
      )}
    </>
  );
}
