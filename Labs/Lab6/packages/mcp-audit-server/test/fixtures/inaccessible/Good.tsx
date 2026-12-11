// FIXTURE — accessible counterpart; must produce no issues.
export function Good({ liked, like, label }: { liked: boolean; like: () => void; label: string }) {
  return (
    <section>
      <button type="button" aria-pressed={liked} aria-label="Thích bài viết" onClick={like}>
        <span aria-hidden="true">♥</span>
      </button>
      <button type="submit">Đăng bài</button>
      <button type="button" onClick={like}>
        {label}
      </button>
      <button type="button" onClick={like}>
        <img src="/x.png" alt="Đóng" />
      </button>
    </section>
  );
}
