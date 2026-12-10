import { useCallback, useEffect, useRef, useState } from 'react';
import { useAppDispatch } from '../context/AppProvider.jsx';
import { signAppeal } from '../lib/api.js';
import { auth } from '../lib/firebase.js';
import RecoilTelemetryHud from './RecoilTelemetryHud.jsx';

export default function ReelCard({ reel, onRequestPlay }) {
  const cardRef = useRef(null);
  const videoRef = useRef(null);
  const signControllerRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackError, setPlaybackError] = useState('');
  const [signError, setSignError] = useState('');
  const [isSigning, setIsSigning] = useState(false);
  // uid đã ký reel này trong phiên; so với user hiện tại để đổi tài khoản thì không hiện "Signed" sai.
  const [signedUid, setSignedUid] = useState(null);
  const currentUid = auth?.currentUser?.uid ?? null;
  const isSigned = signedUid !== null && signedUid === currentUid;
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

  const handleSign = useCallback(async () => {
    // Đang gửi hoặc đã ký: không gửi thêm request.
    if (signControllerRef.current || isSigned) {
      return;
    }
    // Chưa đăng nhập: nhắc đăng nhập, không gọi API.
    if (!auth?.currentUser) {
      setSignError('Sign in with Google (top of the page) to sign this appeal.');
      return;
    }

    const controller = new AbortController();
    signControllerRef.current = controller;
    const uid = auth.currentUser.uid;
    setIsSigning(true);
    setSignError('');

    try {
      const { reel: updatedReel } = await signAppeal(reel._id, {
        signal: controller.signal,
      });
      // 200 hay 409 đều lấy số đếm từ server → không bao giờ hiển thị số tự cộng ở client.
      if (updatedReel) {
        dispatch({ type: 'UPDATE_EVIDENCE_REEL', payload: updatedReel });
      }
      // 200 = vừa ký, 409 (alreadySigned) = đã ký từ trước, ví dụ sau F5: cả hai đều là "Signed".
      setSignedUid(uid);
    } catch (requestError) {
      if (requestError.name !== 'AbortError') {
        setSignError(requestError.message || 'Could not sign this appeal.');
      }
    } finally {
      if (signControllerRef.current === controller) {
        signControllerRef.current = null;
        setIsSigning(false);
      }
    }
  }, [dispatch, reel._id, isSigned]);

  useEffect(() => {
    return () => {
      const controller = signControllerRef.current;
      signControllerRef.current = null;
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
      <div className="reel-card__details">
        {/* HUD nằm trong khung details (không absolute) để không bị header fixed đè. */}
        <RecoilTelemetryHud reel={reel} />
        <h2>{reel.title}</h2>
        <p>
          {reel.playerTag} · {reel.stage}
        </p>
        {playbackError && <p role="status">{playbackError}</p>}
        <p>Appeal signatures: {reel.endorsements ?? 0}</p>
        {/* Play/Pause nằm trong khung details neo ở đáy (không absolute) để không chồng lên header fixed. */}
        <div className="reel-card__actions">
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
          <button
            type="button"
            className="reel-card__sign"
            aria-pressed={isSigned}
            aria-busy={isSigning}
            aria-label={`${isSigned ? 'Signed appeal for' : 'Sign appeal for'} ${reel.title}`}
            onClick={handleSign}
          >
            {isSigning ? 'Signing…' : isSigned ? 'Signed ✓' : 'Sign appeal'}
          </button>
        </div>
        {signError && <p role="alert">{signError}</p>}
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
