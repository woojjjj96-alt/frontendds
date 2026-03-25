'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { HeatDataProvider, useHeatData } from '@/components/layout/HeatDataProvider'

/* ------------------------------------------------------------------ */
/*  Navigation items                                                   */
/* ------------------------------------------------------------------ */
const NAV_ITEMS = [
  {
    href: '/main',
    label: '대시보드',
    icon: (
      <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
        <rect x="2" y="2" width="7" height="8" rx="1.5" stroke="currentColor" strokeWidth="1.5" />
        <rect x="11" y="2" width="7" height="5" rx="1.5" stroke="currentColor" strokeWidth="1.5" />
        <rect x="2" y="12" width="7" height="6" rx="1.5" stroke="currentColor" strokeWidth="1.5" />
        <rect x="11" y="9" width="7" height="9" rx="1.5" stroke="currentColor" strokeWidth="1.5" />
      </svg>
    ),
  },
  {
    href: '/main/learning',
    label: '학습/시뮬',
    icon: (
      <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
        <path d="M4 16V8l4-4 4 6 4-3v9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    href: '/main/plan',
    label: '운영계획',
    icon: (
      <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
        <path d="M4 3h12a1 1 0 011 1v12a1 1 0 01-1 1H4a1 1 0 01-1-1V4a1 1 0 011-1z" stroke="currentColor" strokeWidth="1.5" />
        <path d="M3 7h14M7 3v14" stroke="currentColor" strokeWidth="1.5" />
      </svg>
    ),
  },
  {
    href: '/main/settings',
    label: '설정',
    icon: (
      <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
        <circle cx="10" cy="10" r="2.5" stroke="currentColor" strokeWidth="1.5" />
        <path d="M10 2v2.5M10 15.5V18M18 10h-2.5M4.5 10H2M15.66 4.34l-1.77 1.77M6.11 13.89l-1.77 1.77M15.66 15.66l-1.77-1.77M6.11 6.11L4.34 4.34" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    ),
  },
]

/* ------------------------------------------------------------------ */
/*  Connection indicator                                               */
/* ------------------------------------------------------------------ */
function ConnectionStatus({ collapsed }: { collapsed?: boolean }) {
  const { isConnected, lastUpdate } = useHeatData()

  const timeStr = lastUpdate
    ? lastUpdate.toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })
    : '--:--'

  return (
    <div className={`flex items-center gap-1.5 py-1.5 ${collapsed ? 'justify-center px-0' : 'px-2'}`}>
      <span
        className={`block w-[7px] h-[7px] rounded-full flex-shrink-0 ${
          isConnected ? 'bg-status-safe' : 'bg-text-placeholder'
        }`}
      />
      {!collapsed && (
        <span className="text-caption text-text-muted truncate">
          {isConnected ? `연결됨 ${timeStr}` : '연결 끊김'}
        </span>
      )}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/*  Sidebar                                                            */
/* ------------------------------------------------------------------ */
function Sidebar({ collapsed, onToggle }: { collapsed: boolean; onToggle: () => void }) {
  const pathname = usePathname()
  const sidebarWidth = collapsed ? 56 : 220

  return (
    <aside
      className="fixed top-0 left-0 h-screen flex flex-col bg-surface border-r border-border overflow-hidden"
      style={{ width: sidebarWidth, transition: 'width 200ms ease' }}
    >
      {/* Logo area */}
      <div className={`flex items-center h-[56px] flex-shrink-0 border-b border-border ${collapsed ? 'justify-center px-0' : 'gap-1.5 px-3'}`}>
        <div className="w-[28px] h-[28px] rounded-sm bg-accent flex items-center justify-center flex-shrink-0">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <path
              d="M8 2C5.5 5 3 7.5 3 10a5 5 0 0010 0c0-2.5-2.5-5-5-8z"
              fill="white"
              fillOpacity="0.9"
            />
          </svg>
        </div>
        {!collapsed && (
          <div className="flex flex-col min-w-0">
            <span className="text-body font-semibold text-text-primary leading-tight truncate">
              Heat DSS
            </span>
            <span className="text-caption text-text-muted leading-tight truncate">
              열 운영 의사결정
            </span>
          </div>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto scrollbar-thin py-1.5 px-1.5">
        <ul className="flex flex-col gap-0.5">
          {NAV_ITEMS.map((item) => {
            const isActive =
              item.href === '/main'
                ? pathname === '/main'
                : pathname.startsWith(item.href)

            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  title={collapsed ? item.label : undefined}
                  className={`
                    flex items-center gap-1.5 py-[10px] rounded-sm
                    transition-all duration-200 ease-apple
                    ${collapsed ? 'justify-center px-0' : 'px-1.5'}
                    ${
                      isActive
                        ? 'bg-accent-subtle text-accent font-medium'
                        : 'text-text-secondary hover:bg-surface-tertiary'
                    }
                  `}
                >
                  <span className="flex-shrink-0 w-[20px] h-[20px]">{item.icon}</span>
                  {!collapsed && <span className="text-body-sm truncate">{item.label}</span>}
                </Link>
              </li>
            )
          })}
        </ul>
      </nav>

      {/* Toggle button */}
      <div className="flex-shrink-0 px-1.5 py-1">
        <button
          onClick={onToggle}
          className="w-full flex items-center justify-center py-1.5 rounded-sm text-text-secondary hover:bg-surface-tertiary transition-colors duration-150"
          title={collapsed ? '사이드바 펼치기' : '사이드바 접기'}
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 16 16"
            fill="none"
            style={{ transform: collapsed ? 'rotate(0deg)' : 'rotate(180deg)', transition: 'transform 200ms ease' }}
          >
            <path d="M6 3l5 5-5 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>

      {/* Connection status */}
      <div className="flex-shrink-0 border-t border-border px-1.5 py-1.5">
        <ConnectionStatus collapsed={collapsed} />
      </div>
    </aside>
  )
}

/* ------------------------------------------------------------------ */
/*  Layout                                                             */
/* ------------------------------------------------------------------ */
export default function MainLayout({ children }: { children: React.ReactNode }) {
  const [collapsed, setCollapsed] = useState(true)
  const sidebarWidth = collapsed ? 56 : 220

  return (
    <HeatDataProvider>
      <div className="flex min-h-screen">
        <Sidebar collapsed={collapsed} onToggle={() => setCollapsed((c) => !c)} />
        <main
          className="flex-1 min-h-screen bg-background"
          style={{ marginLeft: sidebarWidth, transition: 'margin-left 200ms ease' }}
        >
          {children}
        </main>
      </div>
    </HeatDataProvider>
  )
}
