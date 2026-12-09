import { useCallback, useEffect, useRef, useState } from 'react';
import { useAppDispatch } from '../context/AppProvider.jsx';
import { endorseReel } from '../lib/api.js';
import RecoilTelemetryHud from './RecoilTelemetryHud.jsx';

export default function ReelCard({ reel, onRequestPlay }) {
  const cardRef = useRef(null);
  const videoRef = useRef(null);
  const endorseControllerRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackError, setPlaybackError] = useState('');
  const [endorseError, setEndorseError] = useState('');
  const [isEndorsing, setIsEndorsing] = useState(false);
  const dispatch = useAppDispatch();

  const startPlayback = useCallback(() => {
    const video = videoRef.current;
    if (!video || !video.paused) {
      return;
    }

    onRequestPlay(video);
    setPlaybackError('');
    video
      .play()
      .then(() => setIsPlaying(true))
      .catch(() => {
        video.muted = true;
        video
          .play()
          .then(() => {
            setPlaybackError('');
            setIsPlaying(true);
          })
          .catch(() => {
            setIsPlaying(false);
            setPlaybackError('Playback was blocked. Use Play to retry.');
          });
      });
  }, [onRequestPlay]);

  const handleEndorse = useCallback(async () => {
    if (endorseControllerRef.current) {
      return;
    }

    const controller = new AbortController();
    endorseControllerRef.current = controller;
    setIsEndorsing(true);
    setEndorseError('');

    try {
      const updatedReel = await endorseReel(reel._id, { signal: controller.signal });
      dispatch({ type: 'UPDATE_EVIDENCE_REEL', payload: updatedReel });
    } catch (requestError) {
      if (requestError.name !== 'AbortError') {
        setEndorseError(requestError.message || 'Could not endorse this reel.');
      }
    } finally {
      if (endorseControllerRef.current === controller) {
        endorseControllerRef.current = null;
        setIsEndorsing(false);
      }
    }
  }, [dispatch, reel._id]);

  useEffect(() => {
    return () => {
      const controller = endorseControllerRef.current;
      endorseControllerRef.current = null;
      controller?.abort();
    };
  }, []);

  useEffect(() => {
    const card = cardRef.current;
    const video = videoRef.current;
    if (!card || !video) {
      return undefined;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && entry.intersectionRatio >= 0.75) {
          startPlayback();
        } else if (!video.paused) {
          video.pause();
          setIsPlaying(false);
        }
      },
      { threshold: 0.75 },
    );

    observer.observe(card);
    return () => {
      observer.disconnect();
      video.pause();
    };
  }, [startPlayback]);

  return (
    <article ref={cardRef} className="reel-card" aria-label={reel.title}>
      <video
        ref={videoRef}
        className="reel-card__video"
        src={reel.videoUrl}
        controls
        playsInline
        preload="metadata"
        aria-label={`Video: ${reel.title}`}
        onPlay={() => {
          setIsPlaying(true);
          onRequestPlay(videoRef.current);
        }}
        onPause={() => setIsPlaying(false)}
      />
      <button
        type="button"
        className="reel-card__play-toggle"
        aria-label={`${isPlaying ? 'Pause' : 'Play'} ${reel.title}`}
        aria-pressed={isPlaying}
        onClick={() => {
          if (videoRef.current?.paused) {
            startPlayback();
          } else {
            videoRef.current?.pause();
          }
        }}
      >
        {isPlaying ? 'Pause' : 'Play'}
      </button>
      <div className="reel-card__details">
        {/* HUD nằm trong khung details (không absolute) để không bị header fixed đè. */}
        <RecoilTelemetryHud reel={reel} />
        <h2>{reel.title}</h2>
        <p>
          {reel.playerTag} · {reel.stage}
        </p>
        {playbackError && <p role="status">{playbackError}</p>}
        <p>Endorsements: {reel.endorsements ?? 0}</p>
        <button type="button" disabled={isEndorsing} onClick={handleEndorse}>
          {isEndorsing ? 'Endorsing…' : `Endorse ${reel.endorsements ?? 0}`}
        </button>
        {endorseError && <p role="alert">{endorseError}</p>}
      </div>
      <div className="reel-card__ticker" aria-hidden="true">
        <div className="reel-card__ticker-track">
          <span>COMMUNITY EVIDENCE | REVIEW THE CLIP | SUPPORT TRANSPARENT APPEALS | </span>
          <span>COMMUNITY EVIDENCE | REVIEW THE CLIP | SUPPORT TRANSPARENT APPEALS | </span>
        </div>
      </div>
    </article>
  );
}
