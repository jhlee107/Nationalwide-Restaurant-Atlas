import React from 'react';
import { Smartphone, Share, Download, X } from 'lucide-react';

interface InstallGuideModalProps {
  onClose: () => void;
  onShare: () => void;
}

/** 홈 화면에 앱처럼 설치하는 방법 안내 (정적 사이트라 설치 버튼은 브라우저 메뉴에 있다). */
export const InstallGuideModal: React.FC<InstallGuideModalProps> = ({ onClose, onShare }) => {
  const rows: { title: string; body: string }[] = [
    {
      title: '아이폰 · Safari',
      body: "화면 아래 공유 버튼(□↑) → '홈 화면에 추가' → '추가'.",
    },
    {
      title: '안드로이드 · Chrome',
      body: "오른쪽 위 ⋮ 메뉴 → '앱 설치' 또는 '홈 화면에 추가'.",
    },
    {
      title: '카카오톡으로 열었을 때',
      body: "오른쪽 위 ⋯ → '다른 브라우저로 열기'(Safari·Chrome)로 연 뒤 위 방법을 쓰세요. 카톡 안에서는 설치 메뉴가 없습니다.",
    },
  ];

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" style={{ maxWidth: 460 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
            <span
              style={{
                width: 32,
                height: 32,
                borderRadius: 9,
                background: '#C84B31',
                color: '#FFF7EC',
                display: 'grid',
                placeItems: 'center',
                fontFamily: "'Noto Serif KR', serif",
                fontSize: 17,
              }}
            >
              味
            </span>
            <div>
              <h3 className="modal-title" style={{ marginBottom: 1 }}>
                홈 화면에 앱으로 설치
              </h3>
              <p style={{ fontSize: 11.5, color: 'var(--ink-subtle)' }}>
                주소창 없이 전체화면으로 열리고, 한 번 열면 지도 화면이 바로 뜹니다.
              </p>
            </div>
          </div>
          <button className="btn btn-ghost" onClick={onClose} aria-label="닫기">
            <X size={18} />
          </button>
        </div>
        <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {rows.map((r) => (
            <div
              key={r.title}
              style={{
                border: '1px solid var(--border)',
                borderRadius: 10,
                padding: '10px 12px',
                background: 'var(--bg-sea)',
              }}
            >
              <div
                style={{
                  fontSize: 12.5,
                  fontWeight: 700,
                  color: 'var(--celadon)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  marginBottom: 3,
                }}
              >
                <Smartphone size={13} /> {r.title}
              </div>
              <div style={{ fontSize: 12.5, lineHeight: 1.55 }}>{r.body}</div>
            </div>
          ))}
          <div style={{ fontSize: 11.5, color: 'var(--ink-subtle)', lineHeight: 1.5 }}>
            설치가 안 보이면 브라우저를 한 번 새로고침한 뒤 다시 시도해 주세요. 설치는 앱을 따로 받는 것이
            아니라 지금 이 주소를 홈 화면에 바로가기로 놓는 것입니다.
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-ghost" onClick={onShare}>
            <Share size={13} /> 링크 공유
          </button>
          <button className="btn btn-primary" onClick={onClose}>
            <Download size={13} /> 알겠습니다
          </button>
        </div>
      </div>
    </div>
  );
};
