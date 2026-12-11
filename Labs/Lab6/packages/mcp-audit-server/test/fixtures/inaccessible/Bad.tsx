// FIXTURE — intentionally inaccessible markup used by the audit_wcag_buttons tests.
export function Bad({ like }: { like: () => void }) {
  return (
    <section>
      <div className="post__option" onClick={() => like()}>
        Like
      </div>
      <span onClick={() => (1 > 0 ? like() : undefined)}>Share</span>
      <button type="button" onClick={like}>
        <svg aria-hidden="true" />
      </button>
      <button onClick={like}>Save</button>
    </section>
  );
}
