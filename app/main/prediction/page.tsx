'use client'

import React from 'react'

export default function PredictionPage() {
  return (
    <div className="p-6 min-h-screen flex items-center justify-center">
      <div className="card px-8 py-6 text-center max-w-md w-full">
        <div className="w-[48px] h-[48px] rounded-xl bg-surface-tertiary flex items-center justify-center mx-auto mb-3">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
            <path
              d="M3 18l5-5 4 3 9-11"
              stroke="#8E8E93"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M17 4h4v4"
              stroke="#8E8E93"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
        <h1 className="text-title-2 text-text-primary">수요예측</h1>
        <p className="text-body text-text-muted mt-1.5">
          수요예측 페이지 준비 중입니다
        </p>
      </div>
    </div>
  )
}
