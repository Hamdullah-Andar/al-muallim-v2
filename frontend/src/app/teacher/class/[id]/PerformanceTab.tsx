'use client'

import React, { useEffect, useState } from 'react'
import { getClassAssignmentPerformanceAction } from './actions'

interface PerformanceTabProps {
  classId: string
}

export default function PerformanceTab({ classId }: PerformanceTabProps) {
  const now = new Date()
  const defaultMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`

  const [period, setPeriod] = useState<'current_week' | 'last_week' | 'month'>('current_week')
  const [month, setMonth] = useState<string>(defaultMonth)
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    setLoading(true)
    setError(null)
    getClassAssignmentPerformanceAction(classId, period, month)
      .then((res) => {
        if (!active) return
        setData(res)
      })
      .catch((err: any) => {
        if (!active) return
        setError(err?.message || 'Failed to load assignment performance')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [classId, period, month])

  const excelQuery = `period=${encodeURIComponent(period)}${period === 'month' ? `&month=${encodeURIComponent(month)}` : ''}`

  return (
    <div className="bg-white dark:bg-black/40 rounded-2xl border border-black/5 dark:border-white/5 shadow-sm overflow-hidden">
      {/* Header & Filters */}
      <div className="p-6 md:p-8 border-b border-black/5 dark:border-white/5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-[#092B2B] dark:text-white">
            Assignments Performance
          </h2>
          <p className="text-sm opacity-60 font-medium mt-1">
            {data?.period?.label
              ? `Showing: ${data.period.label}`
              : 'Weekly & monthly breakdown of assigned student tasks'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Period Switcher */}
          <div className="flex bg-gray-100 dark:bg-white/5 p-1 rounded-xl text-xs font-bold">
            <button
              type="button"
              onClick={() => setPeriod('current_week')}
              className={`px-3.5 py-2 rounded-lg transition-all ${
                period === 'current_week'
                  ? 'bg-[#092B2B] text-white shadow-sm'
                  : 'text-gray-600 dark:text-gray-300 hover:text-black'
              }`}
            >
              Current Week
            </button>
            <button
              type="button"
              onClick={() => setPeriod('last_week')}
              className={`px-3.5 py-2 rounded-lg transition-all ${
                period === 'last_week'
                  ? 'bg-[#092B2B] text-white shadow-sm'
                  : 'text-gray-600 dark:text-gray-300 hover:text-black'
              }`}
            >
              Last Week
            </button>
            <button
              type="button"
              onClick={() => setPeriod('month')}
              className={`px-3.5 py-2 rounded-lg transition-all ${
                period === 'month'
                  ? 'bg-[#092B2B] text-white shadow-sm'
                  : 'text-gray-600 dark:text-gray-300 hover:text-black'
              }`}
            >
              Monthly
            </button>
          </div>

          {period === 'month' && (
            <input
              type="month"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              className="px-3 py-2 rounded-xl border border-black/10 dark:border-white/10 bg-gray-50 dark:bg-black/60 text-xs font-bold"
            />
          )}

          {/* Whole-Class Excel Download */}
          <a
            href={`/api/reports/class/${classId}/excel?${excelQuery}`}
            download
            className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors flex items-center gap-2 shadow-sm"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            <span>Download Class Excel (.xlsx)</span>
          </a>
        </div>
      </div>

      {/* Table Content */}
      {loading ? (
        <div className="p-12 text-center text-sm opacity-60 font-medium">
          Loading assignment performance...
        </div>
      ) : error ? (
        <div className="p-12 text-center text-sm text-red-600 font-bold">{error}</div>
      ) : !data?.assignments?.length ? (
        <div className="p-12 text-center text-sm opacity-60 font-medium">
          No active assignments in this classroom yet. Create an assignment to track performance here.
        </div>
      ) : !data?.rows?.length ? (
        <div className="p-12 text-center text-sm opacity-60 font-medium">
          No enrolled students in this classroom yet.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm border-collapse">
            <thead className="bg-gray-50 dark:bg-white/5 text-xs uppercase text-gray-500 border-b border-black/5 dark:border-white/5">
              <tr>
                <th className="px-5 py-3.5 font-extrabold sticky left-0 bg-gray-50 dark:bg-[#111] z-10 min-w-[180px]">
                  Student
                </th>
                {data.assignments.map((a: any) => (
                  <th key={a.id} className="px-4 py-3.5 font-extrabold text-center min-w-[140px]">
                    <div className="text-[#092B2B] dark:text-white line-clamp-1" title={a.title}>
                      {a.title}
                    </div>
                    <div className="text-[10px] font-semibold text-gray-400 mt-0.5">
                      {a.category}
                    </div>
                  </th>
                ))}
                <th className="px-4 py-3.5 font-extrabold text-center min-w-[95px]">Overall</th>
                <th className="px-4 py-3.5 font-extrabold text-right min-w-[110px]">Report</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-white/5">
              {data.rows.map((row: any) => (
                <tr key={row.studentId} className="hover:bg-black/[0.02] dark:hover:bg-white/[0.02]">
                  <td className="px-5 py-3.5 font-bold text-[#092B2B] dark:text-white sticky left-0 bg-white dark:bg-[#0f0f0f] z-10">
                    {row.studentName}
                  </td>
                  {data.assignments.map((a: any) => {
                    const cell = row.cells?.[a.id] || { display: '—', pct: 0 }
                    return (
                      <td key={a.id} className="px-4 py-3.5 text-center">
                        <span
                          className={`inline-block px-2.5 py-1 rounded-lg text-xs font-bold ${
                            cell.pct >= 80
                              ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300'
                              : cell.pct > 0
                                ? 'bg-amber-50 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300'
                                : 'bg-gray-100 text-gray-500 dark:bg-white/5 dark:text-gray-400'
                          }`}
                        >
                          {cell.display}
                        </span>
                      </td>
                    )
                  })}
                  <td className="px-4 py-3.5 text-center font-extrabold text-[#0a6c4c]">
                    {row.overallPct}%
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    <a
                      href={`/api/reports/class/${classId}/student/${row.studentId}/excel?${excelQuery}`}
                      download
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300 text-xs font-bold transition-colors"
                      title={`Download ${row.studentName}'s Excel Report`}
                    >
                      Excel ↓
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
