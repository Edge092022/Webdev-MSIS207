import ThemeToggle from './components/ThemeToggle.jsx';
import EvidenceGrid from './components/EvidenceGrid.jsx';
import { useAppState } from './context/AppProvider.jsx';
import './styles/App.css';

export default function App() {
  const { theme } = useAppState();

  return (
    <main className="app-shell">
      <header className="app-header">
        <h1>Lab 5: Real-Time &amp; Agentic Web</h1>
        <ThemeToggle isPressed={theme === 'dark'} />
      </header>
      <EvidenceGrid />
    </main>
  );
}
