'use client'

import React from 'react'

export default function SettingsPage() {
  return (
    <div className="p-6 min-h-screen flex items-center justify-center">
      <div className="card px-8 py-6 text-center max-w-md w-full">
        <div className="w-[48px] h-[48px] rounded-xl bg-surface-tertiary flex items-center justify-center mx-auto mb-3">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
            <circle cx="12" cy="12" r="3" stroke="#8E8E93" strokeWidth="1.5" />
            <path
              d="M12 2v3M12 19v3M22 12h-3M5 12H2M19.07 4.93l-2.12 2.12M7.05 16.95l-2.12 2.12M19.07 19.07l-2.12-2.12M7.05 7.05L4.93 4.93"
              stroke="#8E8E93"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </svg>
        </div>
        <h1 className="text-title-2 text-text-primary">설정</h1>
        <p className="text-body text-text-muted mt-1.5">
          설정 페이지 준비 중입니다
        </p>
      </div>
    </div>
  )
}
