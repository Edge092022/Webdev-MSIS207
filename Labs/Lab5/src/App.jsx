import ThemeToggle from './components/ThemeToggle.jsx';
import AppealDraftPanel from './components/AppealDraftPanel.jsx';
import AuthButton from './components/AuthButton.jsx';
import ChatWorkspace from './components/ChatWorkspace.jsx';
import EvidenceGrid from './components/EvidenceGrid.jsx';
import ReelsFeed from './components/ReelsFeed.jsx';
import { useAppDispatch, useAppState } from './context/AppProvider.jsx';
import { useEvidenceMcp } from './hooks/useEvidenceMcp.js';
import { useWebMcpChatTools } from './hooks/useWebMcpChatTools.js';
import { useWebMcpRegistry } from './hooks/useWebMcpRegistry.js';
import './styles/App.css';

export default function App() {
  const { activeRoom, activeTab, theme } = useAppState();
  const dispatch = useAppDispatch();
  useEvidenceMcp();
  useWebMcpChatTools(activeRoom);
  useWebMcpRegistry();

  return (
    <main className={activeTab === 'reels' ? 'app-shell app-shell--reels' : 'app-shell'}>
      <header className={activeTab === 'reels' ? 'app-header app-header--overlay' : 'app-header'}>
        {activeTab !== 'reels' && <h1>Lab 5: Real-Time &amp; Agentic Web</h1>}
        <nav className="app-navigation" aria-label="Main navigation">
          <button
            type="button"
            aria-current={activeTab === 'evidence' ? 'page' : undefined}
            onClick={() => dispatch({ type: 'SET_ACTIVE_TAB', payload: 'evidence' })}
          >
            Evidence
          </button>
          <button
            type="button"
            aria-current={activeTab === 'reels' ? 'page' : undefined}
            onClick={() => dispatch({ type: 'SET_ACTIVE_TAB', payload: 'reels' })}
          >
            Reels
          </button>
          <button
            type="button"
            aria-current={activeTab === 'chat' ? 'page' : undefined}
            onClick={() => dispatch({ type: 'SET_ACTIVE_TAB', payload: 'chat' })}
          >
            Chat
          </button>
        </nav>
        <AuthButton />
        <ThemeToggle isPressed={theme === 'dark'} />
      </header>
      {activeTab === 'reels' ? (
        <ReelsFeed />
      ) : activeTab === 'chat' ? (
        <ChatWorkspace />
      ) : (
        <EvidenceGrid />
      )}
      <AppealDraftPanel />
    </main>
  );
}
