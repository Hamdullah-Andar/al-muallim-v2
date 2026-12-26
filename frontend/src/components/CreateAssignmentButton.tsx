'use client'

import { useState } from 'react'
import CreateAssignmentModal from './CreateAssignmentModal'

export default function CreateAssignmentButton({ classId, books = [] }: { classId: string, books?: any[] }) {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <>
      <button 
        onClick={() => setIsOpen(true)}
        className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary-700 hover:bg-primary-800 text-white text-sm font-bold transition-all shadow-sm shrink-0"
      >
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
        </svg>
        <span>Create Assignment</span>
      </button>

      {/* The Dynamic Modal */}
      <CreateAssignmentModal isOpen={isOpen} setIsOpen={setIsOpen} classId={classId} books={books} />
    </>
  )
}
