import { memo } from 'react';
import { useAppDispatch } from '../context/AppProvider.jsx';

function ThemeToggle({ isPressed }) {
  const dispatch = useAppDispatch();

  return (
    <button
      type="button"
      className="theme-toggle"
      aria-label="Toggle color theme"
      aria-pressed={isPressed}
      onClick={() => dispatch({ type: 'TOGGLE_THEME' })}
    >
      {isPressed ? 'Dark mode' : 'Light mode'}
    </button>
  );
}

export default memo(ThemeToggle);
