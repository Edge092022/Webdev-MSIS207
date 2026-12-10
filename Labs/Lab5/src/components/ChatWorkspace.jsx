import { useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { useAppDispatch, useAppState } from '../context/AppProvider.jsx';
import { auth } from '../lib/firebase.js';
import { getRoomMessages, sendRoomMessage } from '../lib/api.js';
import { ROOMS } from '../lib/rooms.js';
import { useRealtimeRoom } from '../hooks/useRealtimeRoom.js';
import '../styles/ChatWorkspace.css';

function formatMessageTime(createdAt) {
  const date = new Date(createdAt);
  return Number.isNaN(date.getTime())
    ? ''
    : date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export default function ChatWorkspace() {
  const { activeRoom, messages } = useAppState();
  const dispatch = useAppDispatch();
  const [user, setUser] = useState(auth?.currentUser ?? null);
  const [isAuthReady, setIsAuthReady] = useState(!auth);
  const [draft, setDraft] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState('');
  // Trạng thái UI cục bộ của drawer (không cần vào store chung).
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  // Đổi phòng chỉ đổi activeRoom; hook tự cleanup phòng cũ (rules 13.5.4).
  useRealtimeRoom(activeRoom);
  const activeRoomName = ROOMS.find((room) => room.id === activeRoom)?.name ?? activeRoom;

  useEffect(() => {
    if (!auth) {
      return undefined;
    }

    return onAuthStateChanged(
      auth,
      (currentUser) => {
        setUser(currentUser);
        setIsAuthReady(true);
      },
      (authError) => {
        setError(authError.message);
        setIsAuthReady(true);
      },
    );
  }, []);

  const userId = user?.uid;
  useEffect(() => {
    if (!userId) {
      setIsLoading(false);
      return undefined;
    }

    const controller = new AbortController();
    setIsLoading(true);
    setError('');

    async function loadMessages() {
      try {
        const roomMessages = await getRoomMessages(activeRoom, {
          signal: controller.signal,
        });
        dispatch({ type: 'MERGE_MESSAGES', payload: roomMessages });
      } catch (requestError) {
        if (requestError.name !== 'AbortError') {
          setError(requestError.message || 'Could not load messages.');
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    void loadMessages();
    return () => controller.abort();
  }, [activeRoom, dispatch, userId]);

  async function handleSubmit(event) {
    event.preventDefault();
    const text = draft.trim();
    if (!text || !user || isSending) {
      return;
    }

    setIsSending(true);
    setError('');
    try {
      const message = await sendRoomMessage(activeRoom, text);
      dispatch({ type: 'APPEND_MESSAGE', payload: message });
      setDraft('');
    } catch (requestError) {
      setError(requestError.message || 'Could not send message.');
    } finally {
      setIsSending(false);
    }
  }

  return (
    <section className="chat-workspace" aria-label="Community chat">
      <h2>Community chat</h2>
      <div className="chat-workspace__layout">
        {/* Drawer phòng (HW3-05): container < 600px → ẩn sau nút toggle; ≥ 600px → cột bên luôn hiện (CSS @container). */}
        <aside className="chat-workspace__sidebar">
          <button
            type="button"
            className="chat-workspace__drawer-toggle"
            aria-expanded={isDrawerOpen}
            aria-controls="chat-rooms-drawer"
            onClick={() => setIsDrawerOpen((open) => !open)}
          >
            Rooms: {activeRoomName}
          </button>
          <nav
            id="chat-rooms-drawer"
            className="chat-workspace__rooms"
            aria-label="Chat rooms"
            data-open={isDrawerOpen}
            onKeyDown={(event) => {
              if (event.key === 'Escape') setIsDrawerOpen(false);
            }}
          >
            {ROOMS.map((room) => (
              <button
                key={room.id}
                type="button"
                aria-pressed={room.id === activeRoom}
                onClick={() => {
                  dispatch({ type: 'SET_ROOM', payload: room.id });
                  setIsDrawerOpen(false);
                }}
              >
                {room.name}
              </button>
            ))}
          </nav>
        </aside>
        <div className="chat-workspace__main">
          <h3 className="chat-workspace__room-title">{activeRoomName}</h3>
          {!isAuthReady && <p role="status">Checking sign-in status…</p>}
          {isAuthReady && !user && <p>Sign in with Google to read and send messages.</p>}
          {error && <p className="chat-workspace__error" role="alert">{error}</p>}
          {user && isLoading && <p role="status">Loading message history…</p>}
          <ol className="chat-workspace__messages" aria-live="polite" aria-relevant="additions text">
            {user &&
              messages.map((message) => (
                <li className="chat-workspace__message" key={message._id}>
                  <div className="chat-workspace__message-meta">
                    <strong>{message.senderName}</strong>
                    <time dateTime={message.createdAt}>{formatMessageTime(message.createdAt)}</time>
                  </div>
                  <p>{message.text}</p>
                </li>
              ))}
          </ol>
          {user && messages.length === 0 && !isLoading && <p>No messages yet. Start the conversation.</p>}
          <form className="chat-workspace__form" onSubmit={handleSubmit}>
            <label htmlFor="chat-message">Message</label>
            <textarea
              id="chat-message"
              value={draft}
              maxLength={2000}
              rows={3}
              onChange={(event) => setDraft(event.target.value)}
              disabled={!user || isSending}
            />
            <button type="submit" disabled={!user || !draft.trim() || isSending}>
              {isSending ? 'Sending…' : 'Send'}
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}
