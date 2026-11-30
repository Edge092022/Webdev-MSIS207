import ThemeToggle from './components/ThemeToggle.jsx';
import { useAppState } from './context/AppProvider.jsx';

export default function App() {
  const { theme } = useAppState();

  return (
    <main>
      <ThemeToggle isPressed={theme === 'dark'} />
      Lab 5: Real-Time &amp; Agentic Web
    </main>
  );
}
