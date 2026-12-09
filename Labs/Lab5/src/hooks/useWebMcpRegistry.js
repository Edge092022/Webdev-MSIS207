import { useEffect } from 'react';
import { buildWebMcpTools, registerWebMcpTools } from '../agent/webmcpRegistry.js';
import { useAppDispatch } from '../context/AppProvider.jsx';

// Hook duy nhất đăng ký tool HW2 (rules 13.4.1). Effect = đồng bộ với hệ thống ngoài (WebMCP).
export function useWebMcpRegistry() {
  const dispatch = useAppDispatch();

  useEffect(() => {
    // Feature-detect: trình duyệt không có WebMCP → không làm gì, app chạy bình thường (rules 8.1).
    const mc = document.modelContext ?? navigator.modelContext;
    if (!mc) {
      return undefined;
    }
    return registerWebMcpTools(mc, buildWebMcpTools({ dispatch }));
  }, [dispatch]);
}
