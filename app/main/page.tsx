'use client'

import React from 'react'
import DashboardHeader from '@/components/dashboard/DashboardHeader'
import KpiStrip from '@/components/dashboard/KpiStrip'
import StorageChart from '@/components/dashboard/StorageChart'
import DemandChart from '@/components/dashboard/DemandChart'
import StatusPanel from '@/components/dashboard/StatusPanel'
import HourlySummary from '@/components/dashboard/HourlySummary'
import { GuideTarget } from '@/components/guide/GuideBubble'

export default function DashboardPage() {
  return (
    <div className="p-5 space-y-4 min-h-screen">
      <DashboardHeader />
      <GuideTarget id="kpi-strip"><KpiStrip /></GuideTarget>

      <div className="grid grid-cols-5 gap-4 items-stretch">
        <div className="col-span-3 space-y-4">
          <GuideTarget id="storage-chart"><StorageChart /></GuideTarget>
          <GuideTarget id="demand-chart"><DemandChart /></GuideTarget>
        </div>
        <div className="col-span-2 flex flex-col">
          <GuideTarget id="status-panel"><StatusPanel /></GuideTarget>
        </div>
      </div>

      <GuideTarget id="hourly-summary"><HourlySummary /></GuideTarget>
    </div>
  )
}
