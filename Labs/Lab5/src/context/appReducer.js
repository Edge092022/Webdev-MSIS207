export const initialState = {
  theme: 'light',
  activeTab: 'evidence',
  evidenceList: [],
  filterTag: 'all',
  currentPage: 1,
  pageSize: 6,
  activeRoom: 'community-appeal-hub',
  messages: [],
};

export function appReducer(state = initialState, action) {
  switch (action.type) {
    case 'SET_THEME':
      return { ...state, theme: action.payload };
    case 'TOGGLE_THEME':
      return { ...state, theme: state.theme === 'dark' ? 'light' : 'dark' };
    case 'SET_ACTIVE_TAB':
      return { ...state, activeTab: action.payload };
    case 'SET_EVIDENCE_LIST':
      return { ...state, evidenceList: action.payload };
    case 'UPDATE_EVIDENCE_REEL': {
      const index = state.evidenceList.findIndex((item) => item._id === action.payload._id);
      if (index === -1) {
        return state;
      }

      const evidenceList = state.evidenceList.slice();
      evidenceList[index] = { ...evidenceList[index], ...action.payload };
      return { ...state, evidenceList };
    }
    case 'SET_FILTER':
      return { ...state, filterTag: action.payload, currentPage: 1 };
    case 'SET_PAGE':
      return { ...state, currentPage: action.payload };
    case 'SET_PAGE_SIZE':
      return { ...state, pageSize: action.payload, currentPage: 1 };
    case 'SET_ROOM':
      return { ...state, activeRoom: action.payload, messages: [] };
    case 'APPEND_MESSAGE': {
      const message = action.payload;
      const isDuplicate =
        message._id != null && state.messages.some((item) => item._id === message._id);

      if (isDuplicate) {
        return state;
      }

      return { ...state, messages: [...state.messages, message] };
    }
    case 'MERGE_MESSAGES': {
      const messagesById = new Map();
      for (const message of state.messages) {
        if (message._id != null) {
          messagesById.set(message._id, message);
        }
      }
      for (const message of action.payload) {
        if (message._id != null && !messagesById.has(message._id)) {
          messagesById.set(message._id, message);
        }
      }

      const messages = [...messagesById.values()].sort(
        (first, second) =>
          new Date(first.createdAt ?? 0).getTime() -
          new Date(second.createdAt ?? 0).getTime(),
      );
      return { ...state, messages };
    }
    default:
      return state;
  }
}
