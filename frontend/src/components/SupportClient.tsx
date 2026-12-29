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
  const [isSending, setIsSending] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const rawWhatsapp = process.env.NEXT_PUBLIC_SUPPORT_WHATSAPP || ''
  const whatsappDigits = rawWhatsapp.replace(/\D/g, '')
  const whatsappHref = whatsappDigits
    ? `https://wa.me/${whatsappDigits}?text=${encodeURIComponent("Assalamu Alaikum, I need help with Al-Mu'allim.")}`
    : null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!subject.trim() || !message.trim() || isSending) return
    setIsSending(true)
    setErrorMsg(null)
    try {
      const res = await fetch('/api/support', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subject: subject.trim(),
          message: message.trim(),
        }),
      })
      const data = await res.json()
      if (!res.ok || !data.success) {
        setErrorMsg(data.message || 'Failed to send support message.')
      } else {
        setSubmitted(true)
        setSubject('')
        setMessage('')
      }
    } catch {
      setErrorMsg('Network error. Please try again.')
    } finally {
      setIsSending(false)
    }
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
          <h3 className="text-base font-bold text-[#092B2B] dark:text-white">
            {classesHref.includes('/teacher/') ? 'My Classes' : 'Joined Classes'}
          </h3>
          <p className="text-xs text-gray-500 mt-1">
            {classesHref.includes('/teacher/')
              ? 'Manage your classrooms, rosters, and assignments.'
              : 'View enrolled courses or join a class with a code.'}
          </p>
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
              {errorMsg && (
                <p className="text-xs font-semibold text-red-600 bg-red-50 dark:bg-red-950/30 px-3 py-2 rounded-lg">
                  {errorMsg}
                </p>
              )}
              <button
                type="submit"
                disabled={isSending}
                className="px-5 py-2.5 rounded-xl bg-[#0a6c4c] hover:bg-[#08553c] text-white text-sm font-bold transition-all shadow-sm disabled:opacity-60"
              >
                {isSending ? 'Sending...' : 'Submit Request'}
              </button>
            </form>
          )}
        </div>
      </div>

      {whatsappHref && (
        <a
          href={whatsappHref}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Chat on WhatsApp"
          title="Chat on WhatsApp"
          className="fixed bottom-6 right-6 z-40 p-2.5 rounded-full bg-[#25D366]/15 hover:bg-[#25D366]/25 transition-all hover:scale-105 group"
        >
          <span className="w-12 h-12 rounded-full bg-[#25D366] group-hover:bg-[#1ebe5d] text-white flex items-center justify-center shadow-lg shadow-[#25D366]/30 transition-colors">
            <svg className="w-7 h-7 fill-current" viewBox="0 0 24 24">
              <path d="M12.031 2c-5.516 0-9.969 4.453-9.969 9.969 0 1.766.469 3.484 1.344 5l-1.406 5.156 5.281-1.375c1.469.797 3.109 1.219 4.75 1.219 5.516 0 9.969-4.453 9.969-9.969S17.547 2 12.031 2zm5.813 14.125c-.25.703-1.438 1.344-2 1.422-.516.078-1.172.109-1.891-.125-.438-.141-1-.328-1.719-.641-3.031-1.313-5.016-4.375-5.172-4.578-.156-.203-1.234-1.641-1.234-3.125s.781-2.219 1.063-2.516c.281-.297.609-.375.813-.375.203 0 .406 0 .578.016.188.016.438-.078.688.531.25.609.859 2.094.938 2.25.078.156.125.344.031.547-.094.203-.141.328-.297.5-.156.172-.328.391-.469.516-.156.156-.313.328-.141.641.172.313.781 1.281 1.672 2.078 1.156 1.031 2.125 1.344 2.438 1.5.313.156.484.125.672-.078.188-.203.766-.891.969-1.203.203-.313.406-.266.688-.156.281.109 1.797.844 2.109 1 .313.156.516.234.594.359.078.125.078.734-.172 1.438z" />
            </svg>
          </span>
        </a>
      )}
    </div>
  )
}
