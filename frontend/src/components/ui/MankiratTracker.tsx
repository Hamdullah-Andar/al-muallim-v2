'use client'

import { useState } from 'react'
import { toggleAssignmentProgress } from '@/app/student/dashboard/actions'

interface MankiratTrackerProps {
  assignment: any;
  initialProgress: any;
}

export default function MankiratTracker({ assignment, initialProgress }: MankiratTrackerProps) {
  const initialPct =
    initialProgress?.completed_value !== undefined &&
    initialProgress?.completed_value !== null &&
    !(initialProgress.completed_value === 0 && initialProgress.is_completed !== true)
      ? Number(initialProgress.completed_value)
      : 100

  const [percentage, setPercentage] = useState<number>(initialPct)
  const [isSaving, setIsSaving] = useState(false)

  const decreasePercentage = async () => {
    if (percentage <= 0 || isSaving) return
    const nextPct = Math.max(0, percentage - 5)
    setPercentage(nextPct)
    setIsSaving(true)

    try {
      await toggleAssignmentProgress(assignment.id, nextPct === 0, nextPct)
    } catch (e) {
      console.error('Failed to update munkarat progress', e)
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div className="bg-white dark:bg-black/40 rounded-[24px] border border-black/5 dark:border-white/5 shadow-sm p-6">
      <div className="flex justify-between items-start gap-3 mb-4">
        <div>
          <h3 className="font-bold text-gray-900 dark:text-white text-lg">
            {assignment.title || 'Avoid Munkarat'}
          </h3>
          <p className="text-xs text-gray-500 mt-0.5">
            Decrease daily towards 0%
          </p>
        </div>
        <span className="bg-orange-100 text-orange-700 text-[10px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wider shrink-0">
          Spiritual Detox
        </span>
      </div>

      <div className="flex items-center gap-4">
        <div className="flex-1">
          <div className="flex justify-between text-xs font-bold mb-1.5">
            <span className="text-gray-600 dark:text-gray-400">Current Level</span>
            <span className={percentage === 0 ? 'text-primary-500' : 'text-orange-600'}>
              {percentage}%
            </span>
          </div>

          <div className="h-2.5 w-full bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden flex">
            <div
              className="h-full transition-all duration-500 rounded-full"
              style={{
                width: `${percentage}%`,
                backgroundColor:
                  percentage > 50 ? '#ef4444' : percentage > 0 ? '#f97316' : '#22c55e',
              }}
            />
          </div>
        </div>

        <button
          type="button"
          onClick={decreasePercentage}
          disabled={percentage === 0 || isSaving}
          title={percentage === 0 ? 'Completed (0%)' : 'Reduce by 5%'}
          className={`w-9 h-9 rounded-full flex items-center justify-center border-2 transition-all shrink-0 ${
            percentage === 0
              ? 'border-primary-200 text-primary-500 bg-primary-50 cursor-default'
              : 'border-orange-200 text-orange-600 hover:bg-orange-50 active:scale-90 cursor-pointer'
          }`}
        >
          {percentage === 0 ? (
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
            </svg>
          ) : (
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
            </svg>
          )}
        </button>
      </div>
    </div>
  )
}
