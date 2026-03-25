'use client'

import React, { useState, useRef, useEffect } from 'react'
import { useGuideStore } from '@/stores/useGuideStore'
import { ALL_GUIDES, type GuideStep } from './guideSteps'

/* Small "i" badge that appears on components when guide is active */
function GuideBadge({ onClick }: { onClick: () => void }) {
  return (
    <button
      onClick={(e) => { e.stopPropagation(); onClick() }}
      className="absolute z-30 flex items-center justify-center w-[18px] h-[18px] rounded-full
                 bg-accent/90 text-white text-[10px] font-bold
                 shadow-sm hover:bg-accent hover:scale-110
                 transition-all duration-150 cursor-pointer"
      style={{ top: 6, right: 6 }}
      title="도움말"
    >
      i
    </button>
  )
}

/* Popover card with guide content */
function GuidePopover({ step, onClose }: { step: GuideStep; onClose: () => void }) {
  return (
    <div
      className="absolute z-40 animate-fade-in"
      style={{
        top: step.placement === 'bottom' ? '100%' : step.placement === 'top' ? 'auto' : '6px',
        bottom: step.placement === 'top' ? '100%' : 'auto',
        right: step.placement === 'left' ? '0' : step.placement === 'right' ? 'auto' : '6px',
        left: step.placement === 'right' ? '100%' : 'auto',
        marginTop: step.placement === 'bottom' ? 8 : 0,
        marginBottom: step.placement === 'top' ? 8 : 0,
        marginLeft: step.placement === 'right' ? 8 : 0,
        marginRight: step.placement === 'left' ? 8 : 0,
      }}
    >
      <div
        className="w-[240px] rounded-lg shadow-elevated border border-border bg-surface p-3"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-1">
          <span className="text-[12px] font-semibold text-accent">{step.title}</span>
          <button
            onClick={onClose}
            className="text-[10px] text-text-muted hover:text-text-secondary"
          >
            닫기
          </button>
        </div>
        <p className="text-[11px] text-text-secondary leading-relaxed">{step.content}</p>
      </div>
    </div>
  )
}

/* Wrapper component: wrap a dashboard section to add guide functionality */
export function GuideTarget({ id, children, className, style }: { id: string; children: React.ReactNode; className?: string; style?: React.CSSProperties }) {
  const active = useGuideStore((s) => s.active)
  const [showPopover, setShowPopover] = useState(false)
  const step = ALL_GUIDES[id]

  if (!step) return <div className={className} style={style}>{children}</div>

  return (
    <div className={`relative ${className || ''}`} data-guide={id} style={style}>
      {children}
      {active && (
        <>
          <GuideBadge onClick={() => setShowPopover(!showPopover)} />
          {showPopover && (
            <GuidePopover step={step} onClose={() => setShowPopover(false)} />
          )}
        </>
      )}
    </div>
  )
}
