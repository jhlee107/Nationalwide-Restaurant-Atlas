import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './styles/atlas.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

// PWA: 홈 화면 설치·오프라인 셸. 배포본에서만 등록한다(개발 서버 캐시 방지).
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    const base = import.meta.env.BASE_URL || '/';
    navigator.serviceWorker.register(`${base}sw.js`, { scope: base }).catch(() => {
      // 등록 실패는 앱 동작에 영향이 없다
    });
  });
}
