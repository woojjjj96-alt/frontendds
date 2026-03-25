'use client'

import React from 'react'

export default function PlanPage() {
  return (
    <div className="p-6 min-h-screen flex items-center justify-center">
      <div className="card px-8 py-6 text-center max-w-md w-full">
        <div className="w-[48px] h-[48px] rounded-xl bg-surface-tertiary flex items-center justify-center mx-auto mb-3">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
            <path
              d="M5 4h14a1.5 1.5 0 011.5 1.5v13a1.5 1.5 0 01-1.5 1.5H5a1.5 1.5 0 01-1.5-1.5v-13A1.5 1.5 0 015 4z"
              stroke="#8E8E93"
              strokeWidth="1.5"
            />
            <path d="M3.5 9h17M9 4v16" stroke="#8E8E93" strokeWidth="1.5" />
          </svg>
        </div>
        <h1 className="text-title-2 text-text-primary">운영계획</h1>
        <p className="text-body text-text-muted mt-1.5">
          운영계획 페이지 준비 중입니다
        </p>
      </div>
    </div>
  )
}
