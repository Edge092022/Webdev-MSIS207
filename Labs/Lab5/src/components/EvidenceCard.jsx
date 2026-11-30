export default function EvidenceCard({ item }) {
  return (
    <article className="evidence-card">
      <h2>{item.title}</h2>
      {item.playerTag && <p>Player: {item.playerTag}</p>}
      {item.stage && <p>Stage: {item.stage}</p>}
      {Number.isFinite(item.fps) && <p>{item.fps} FPS</p>}
    </article>
  );
}
