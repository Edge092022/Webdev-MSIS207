import { useState } from 'react';
import { useAppDispatch, useAppState } from '../context/AppProvider.jsx';
import { APPEAL_DRAFT_MAX_LENGTH } from '../context/appReducer.js';
import { sendRoomMessage } from '../lib/api.js';
import '../styles/AppealDraftPanel.css';

// Phòng nhận appeal. HW3-01 sẽ chuyển sang danh sách phòng chung src/lib/rooms.js.
const APPEAL_ROOM_ID = 'community-appeal-hub';

// Bản nháp do tool WebMCP stage (rules 13.4.3). Tool không gọi API ghi;
// chỉ người dùng bấm "Send appeal" ở đây mới gửi.
export default function AppealDraftPanel() {
  const { appealDraft } = useAppState();
  const dispatch = useAppDispatch();
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState('');

  if (!appealDraft) {
    return null;
  }

  const text = appealDraft.text;

  function handleDiscard() {
    setError('');
    dispatch({ type: 'DISCARD_APPEAL_DRAFT' });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || isSending) {
      return;
    }

    setIsSending(true);
    setError('');
    try {
      await sendRoomMessage(APPEAL_ROOM_ID, trimmed);
      dispatch({ type: 'DISCARD_APPEAL_DRAFT' });
    } catch (requestError) {
      setError(requestError.message || 'Could not send the appeal.');
    } finally {
      setIsSending(false);
    }
  }

  return (
    <section
      className="appeal-draft"
      aria-labelledby="appeal-draft-title"
      onKeyDown={(event) => {
        if (event.key === 'Escape' && !isSending) handleDiscard();
      }}
    >
      <h2 id="appeal-draft-title">Appeal draft</h2>
      <p className="appeal-draft__hint">
        Drafted by an AI agent. Review and edit before sending to Community Appeal Hub.
        {appealDraft.playerTag && <> Player: <strong>{appealDraft.playerTag}</strong>.</>}
      </p>
      {error && (
        <p className="appeal-draft__error" role="alert">
          {error}
        </p>
      )}
      <form onSubmit={handleSubmit}>
        <label htmlFor="appeal-draft-text">Appeal text</label>
        <textarea
          id="appeal-draft-text"
          value={text}
          rows={6}
          maxLength={APPEAL_DRAFT_MAX_LENGTH}
          autoFocus
          disabled={isSending}
          onChange={(event) => dispatch({ type: 'UPDATE_APPEAL_DRAFT', payload: event.target.value })}
        />
        <p className="appeal-draft__count" aria-live="polite">
          {text.length}/{APPEAL_DRAFT_MAX_LENGTH}
        </p>
        <div className="appeal-draft__actions">
          <button type="button" onClick={handleDiscard} disabled={isSending}>
            Discard
          </button>
          <button type="submit" className="appeal-draft__send" disabled={!text.trim() || isSending}>
            {isSending ? 'Sending…' : 'Send appeal'}
          </button>
        </div>
      </form>
    </section>
  );
}
