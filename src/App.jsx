import ThemeToggle from './components/ThemeToggle.jsx';
import EvidenceGrid from './components/EvidenceGrid.jsx';
import { useAppState } from './context/AppProvider.jsx';

export default function App() {
  const { theme } = useAppState();

  return (
    <main>
      <ThemeToggle isPressed={theme === 'dark'} />
      <h1>Lab 5: Real-Time &amp; Agentic Web</h1>
      <EvidenceGrid />
    </main>
  );
}
