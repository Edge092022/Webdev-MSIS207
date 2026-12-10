import { DEFAULT_ROOM_ID, isValidRoomId } from '../lib/rooms.js';

export const initialState = {
  theme: 'light',
  activeTab: 'evidence',
  evidenceList: [],
  filterTag: 'all',
  // Bộ lọc riêng cho Reels (HW1-05); tách khỏi filterTag của EvidenceGrid.
  reelFilter: { playerTag: 'all', stage: 'all' },
  currentPage: 1,
  pageSize: 6,
  activeRoom: DEFAULT_ROOM_ID,
  messages: [],
  // Bản nháp appeal do tool WebMCP stage (HW2-04/05): null | { reelId, playerTag, text }.
  // Chỉ nằm trong state; người dùng tự sửa rồi bấm gửi hoặc hủy ở AppealDraftPanel.
  appealDraft: null,
};

export const APPEAL_DRAFT_MAX_LENGTH = 2000; // khớp giới hạn text của Message trên server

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
    case 'SET_REEL_FILTER':
      // payload là một phần của bộ lọc, ví dụ { playerTag: 'Himass' } hoặc { stage: 'all' }.
      return { ...state, reelFilter: { ...state.reelFilter, ...action.payload } };
    case 'RESET_REEL_FILTER':
      return { ...state, reelFilter: initialState.reelFilter };
    case 'SET_PAGE':
      return { ...state, currentPage: action.payload };
    case 'SET_PAGE_SIZE':
      return { ...state, pageSize: action.payload, currentPage: 1 };
    case 'SET_ROOM':
      // Room lạ hoặc đang ở đúng phòng → giữ nguyên state (không xoá tin vô cớ).
      if (!isValidRoomId(action.payload) || action.payload === state.activeRoom) {
        return state;
      }
      return { ...state, activeRoom: action.payload, messages: [] };
    case 'APPEND_MESSAGE': {
      const message = action.payload;
      // Tin của phòng khác (ví dụ response gửi về sau khi đã đổi phòng) không được lẫn vào phòng hiện tại.
      if (message?.roomId != null && message.roomId !== state.activeRoom) {
        return state;
      }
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
        if (message.roomId != null && message.roomId !== state.activeRoom) {
          continue;
        }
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
    case 'STAGE_APPEAL_DRAFT': {
      const { reelId = null, playerTag = null, text = '' } = action.payload ?? {};
      return {
        ...state,
        appealDraft: {
          reelId,
          playerTag,
          text: String(text).slice(0, APPEAL_DRAFT_MAX_LENGTH),
        },
      };
    }
    case 'UPDATE_APPEAL_DRAFT':
      if (!state.appealDraft) {
        return state;
      }
      return {
        ...state,
        appealDraft: {
          ...state.appealDraft,
          text: String(action.payload ?? '').slice(0, APPEAL_DRAFT_MAX_LENGTH),
        },
      };
    case 'DISCARD_APPEAL_DRAFT':
      return state.appealDraft ? { ...state, appealDraft: null } : state;
    default:
      return state;
  }
}
