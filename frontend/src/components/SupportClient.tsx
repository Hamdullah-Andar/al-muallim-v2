'use client'

import { useState } from 'react'
import Link from 'next/link'
import PageHeader from '@/components/ui/PageHeader'

const FAQS = [
  {
    q: 'How do I join a classroom?',
    a: 'Ask your teacher for the 6-digit class join code, then open "Join New Class" from your profile menu (or on the Joined Classes page) and enter the code.',
  },
  {
    q: 'How are Daily Prayers and Daily Assignments tracked?',
    a: 'Your assigned daily tasks appear on your Dashboard on their scheduled weekdays. Mark Done/Not Done tasks with one click, increment Zikr counters with +, or reduce Munkarat levels toward 0%.',
  },
  {
    q: 'Where can I read Quran and class library books?',
    a: 'Open Global Library (for personal reading) or Library (for class-assigned books and uploaded PDFs). Your reading progress is saved automatically.',
  },
  {
    q: 'Why is a task not showing up today?',
    a: 'Some assignments are scheduled for specific weekdays only (for example, Fridays or class days). You can always view all your active tasks under Assignments or My Habits.',
  },
]

export default function SupportClient({
  breadcrumb = 'PORTAL / SUPPORT',
  dashboardHref = '/student/dashboard',
  libraryHref = '/student/personal-library',
  classesHref = '/student/classes',
}: {
  breadcrumb?: string
  dashboardHref?: string
  libraryHref?: string
  classesHref?: string
}) {
  const [openIndex, setOpenIndex] = useState<number | null>(0)
  const [subject, setSubject] = useState('')
  const [message, setMessage] = useState('')
  const [submitted, setSubmitted] = useState(false)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!subject.trim() || !message.trim()) return
    setSubmitted(true)
    setSubject('')
    setMessage('')
  }

  return (
    <div className="w-full max-w-[1400px] mx-auto space-y-6 animate-in fade-in duration-300 font-sans">
      <PageHeader
        breadcrumb={breadcrumb}
        title="Help & Support Center"
        subtitle="Find quick answers, navigate key sections, or send a message to the academy team."
        actions={
          <Link
            href={dashboardHref}
            className="px-4 py-2.5 rounded-xl bg-[#092B2B] hover:bg-[#0a3838] text-white text-xs font-bold transition-all shadow-sm"
          >
            Back to Dashboard
          </Link>
        }
      />

      {/* Quick Links */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Link
          href={dashboardHref}
          className="bg-white dark:bg-black/40 p-5 rounded-2xl border border-black/5 dark:border-white/10 shadow-sm hover:border-emerald-500/40 transition-all"
        >
          <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-600 mb-1">Home</p>
          <h3 className="text-base font-bold text-[#092B2B] dark:text-white">Daily Dashboard</h3>
          <p className="text-xs text-gray-500 mt-1">Track today&apos;s prayers, habits, and assignments.</p>
        </Link>
        <Link
          href={classesHref}
          className="bg-white dark:bg-black/40 p-5 rounded-2xl border border-black/5 dark:border-white/10 shadow-sm hover:border-emerald-500/40 transition-all"
        >
          <p className="text-[11px] font-bold uppercase tracking-wider text-sky-600 mb-1">Classrooms</p>
          <h3 className="text-base font-bold text-[#092B2B] dark:text-white">Joined Classes</h3>
          <p className="text-xs text-gray-500 mt-1">View enrolled courses or join a class with a code.</p>
        </Link>
        <Link
          href={libraryHref}
          className="bg-white dark:bg-black/40 p-5 rounded-2xl border border-black/5 dark:border-white/10 shadow-sm hover:border-emerald-500/40 transition-all"
        >
          <p className="text-[11px] font-bold uppercase tracking-wider text-amber-600 mb-1">Resources</p>
          <h3 className="text-base font-bold text-[#092B2B] dark:text-white">Digital Library</h3>
          <p className="text-xs text-gray-500 mt-1">Read the Holy Quran and uploaded academy books.</p>
        </Link>
      </div>

      {/* FAQs + Contact Form */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-black/40 p-6 rounded-2xl border border-black/5 dark:border-white/10 shadow-sm space-y-4">
          <h2 className="text-lg font-bold text-[#092B2B] dark:text-white">Frequently Asked Questions</h2>
          <div className="divide-y divide-black/5 dark:divide-white/5">
            {FAQS.map((item, idx) => {
              const isOpen = openIndex === idx
              return (
                <div key={item.q} className="py-3 first:pt-0 last:pb-0">
                  <button
                    type="button"
                    onClick={() => setOpenIndex(isOpen ? null : idx)}
                    className="w-full flex items-center justify-between text-left gap-3 py-1"
                  >
                    <span className="text-sm font-bold text-[#092B2B] dark:text-white">{item.q}</span>
                    <span className="text-emerald-600 font-bold text-lg leading-none">
                      {isOpen ? '−' : '+'}
                    </span>
                  </button>
                  {isOpen && (
                    <p className="text-xs text-gray-600 dark:text-gray-400 mt-2 leading-relaxed">
                      {item.a}
                    </p>
                  )}
                </div>
              )
            })}
          </div>
        </div>

        <div className="bg-white dark:bg-black/40 p-6 rounded-2xl border border-black/5 dark:border-white/10 shadow-sm space-y-4">
          <h2 className="text-lg font-bold text-[#092B2B] dark:text-white">Send a Support Message</h2>
          {submitted ? (
            <div className="p-5 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/40 space-y-2">
              <p className="text-sm font-bold text-emerald-800 dark:text-emerald-300">
                Message received!
              </p>
              <p className="text-xs text-emerald-700/80 dark:text-emerald-400/80">
                Thank you for reaching out. Your teacher or academy administrator will follow up with you soon.
              </p>
              <button
                type="button"
                onClick={() => setSubmitted(false)}
                className="text-xs font-bold text-emerald-700 underline pt-1"
              >
                Send another message
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-500 mb-1">Subject</label>
                <input
                  type="text"
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="e.g. Issue joining a class or assignment question"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-black/10 dark:border-white/10 bg-gray-50 dark:bg-black/40 text-sm outline-none focus:border-emerald-500"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-500 mb-1">Message</label>
                <textarea
                  required
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Describe how we can help you..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-black/10 dark:border-white/10 bg-gray-50 dark:bg-black/40 text-sm outline-none focus:border-emerald-500 resize-none"
                />
              </div>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-[#0a6c4c] hover:bg-[#08553c] text-white text-sm font-bold transition-all shadow-sm"
              >
                Submit Request
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}
