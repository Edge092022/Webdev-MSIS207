import React from 'react';
import { createRoot } from 'react-dom/client';
// Font tiêu đề Cinzel (UI-01), tự host qua @fontsource: không gọi Google Fonts lúc chạy.
import '@fontsource/cinzel/400.css';
import '@fontsource/cinzel/700.css';
import App from './App.jsx';
import { AppProvider } from './context/AppProvider.jsx';

// Mock WebMCP chỉ trong dev (rules 13.4.5). `import.meta.env.DEV` là hằng `false` khi build
// → Vite bỏ cả nhánh và dynamic import, bundle production không chứa mock.
// Cài trước khi render để effect đăng ký tool thấy được `document.modelContext`.
if (import.meta.env.DEV) {
  const { installDevModelContext } = await import('./agent/devModelContextMock.js');
  installDevModelContext();
}

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <AppProvider>
      <App />
    </AppProvider>
  </React.StrictMode>,
);
