export default function ReelCard({ reel }) {
  return (
    <article className="reel-card" aria-label={reel.title}>
      <video
        className="reel-card__video"
        src={reel.videoUrl}
        controls
        playsInline
        preload="metadata"
        aria-label={`Video: ${reel.title}`}
      />
      <div className="reel-card__details">
        <h2>{reel.title}</h2>
        <p>
          {reel.playerTag} · {reel.stage}
        </p>
        <p>{reel.fps} FPS · {reel.verticalRecoilDeg}° vertical recoil</p>
      </div>
    </article>
  );
}
