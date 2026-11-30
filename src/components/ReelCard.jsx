import { useCallback, useEffect, useRef, useState } from 'react';

export default function ReelCard({ reel, onRequestPlay }) {
  const cardRef = useRef(null);
  const videoRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackError, setPlaybackError] = useState('');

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
        <h2>{reel.title}</h2>
        <p>
          {reel.playerTag} · {reel.stage}
        </p>
        <p>{reel.fps} FPS · {reel.verticalRecoilDeg}° vertical recoil</p>
        {playbackError && <p role="status">{playbackError}</p>}
      </div>
    </article>
  );
}
