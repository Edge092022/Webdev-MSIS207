import { createContext, useContext, useEffect, useReducer } from 'react';
import { appReducer, initialState } from './appReducer.js';

const AppStateContext = createContext(undefined);
const AppDispatchContext = createContext(undefined);

export function AppProvider({ children }) {
  const [state, dispatch] = useReducer(appReducer, initialState);

  useEffect(() => {
    document.documentElement.dataset.theme = state.theme;
  }, [state.theme]);

  return (
    <AppStateContext.Provider value={state}>
      <AppDispatchContext.Provider value={dispatch}>
        {children}
      </AppDispatchContext.Provider>
    </AppStateContext.Provider>
  );
}

export function useAppState() {
  const state = useContext(AppStateContext);
  if (state === undefined) {
    throw new Error('useAppState must be used within an AppProvider.');
  }
  return state;
}

export function useAppDispatch() {
  const dispatch = useContext(AppDispatchContext);
  if (dispatch === undefined) {
    throw new Error('useAppDispatch must be used within an AppProvider.');
  }
  return dispatch;
}
