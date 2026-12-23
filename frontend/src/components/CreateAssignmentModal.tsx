'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { createAssignment } from '@/app/teacher/class/[id]/actions'
import { notifyStudentsNewAssignment } from '@/app/actions/notifications'
import { ALL_WEEKDAYS, formatDaysOfWeek } from '@/utils/weekdays'

export default function CreateAssignmentModal({ 
  isOpen, 
  setIsOpen,
  classId,
  books = []
}: { 
  isOpen: boolean, 
  setIsOpen: (v: boolean) => void,
  classId: string,
  books?: any[]
}) {
  const router = useRouter()
  const [catalog, setCatalog] = useState<any[]>([])
  const [catalogLoaded, setCatalogLoaded] = useState(false)
  const [category, setCategory] = useState('')
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('')
  const [customTitle, setCustomTitle] = useState('')
  const [trackingType, setTrackingType] = useState<'checkbox' | 'counter' | 'percentage' | 'prayer_5' | 'reading'>('counter')
  const [targetCount, setTargetCount] = useState<string>('100')
  const [targetUnit, setTargetUnit] = useState<string>('Times')
  const [readingSource, setReadingSource] = useState<'library' | 'quran' | 'upload' | 'link'>('quran')
  const [externalUrl, setExternalUrl] = useState('')
  const [selectedBookId, setSelectedBookId] = useState(books && books.length > 0 ? books[0].id : '')
  const [uploadFile, setUploadFile] = useState<File | null>(null)
  const [uploadBookTitle, setUploadBookTitle] = useState('')
  const [portionUnit, setPortionUnit] = useState('Ayah')
  const [daysOfWeek, setDaysOfWeek] = useState<string[]>([...ALL_WEEKDAYS])
  const [isLoading, setIsLoading] = useState(false)

  const toggleDay = (day: string) => {
    setDaysOfWeek((prev) => {
      if (prev.includes(day)) {
        return prev.length > 1 ? prev.filter((d) => d !== day) : prev
      }
      return ALL_WEEKDAYS.filter((d) => d === day || prev.includes(d))
    })
  }

  useEffect(() => {
    if (!isOpen) return
    setCatalogLoaded(false)
    fetch('/api/task-catalog?scope=class')
      .then((r) => r.json())
      .then((res) => {
        if (res.success && Array.isArray(res.data) && res.data.length > 0) {
          setCatalog(res.data)
          const firstCat = res.data.find((c: any) => c.name === category) || res.data[0]
          setCategory(firstCat.name)
          const firstTpl = firstCat.templates?.[0]
          if (firstTpl) {
            setSelectedTemplateId(firstTpl.id)
            setTrackingType(firstTpl.trackingType || 'checkbox')
            setTargetCount(String(firstTpl.defaultTarget ?? 1))
            setTargetUnit(firstTpl.unit || '')
          } else {
            setSelectedTemplateId(firstCat.allowCustomTitle ? '__custom__' : '')
          }
        } else {
          setCatalog([])
          setCategory('')
          setSelectedTemplateId('')
        }
      })
      .catch(() => {
        setCatalog([])
      })
      .finally(() => setCatalogLoaded(true))
  }, [isOpen])

  if (!isOpen) return null

  const activeCategoryObj = catalog.find((c) => c.name === category)
  const categoryTemplates: any[] = activeCategoryObj?.templates || []
  const allowCustom = Boolean(activeCategoryObj?.allowCustomTitle)
  const isCustomTitleMode = allowCustom && (categoryTemplates.length === 0 || selectedTemplateId === '__custom__')
  const hasValidSelection = Boolean(
    activeCategoryObj && (isCustomTitleMode ? customTitle.trim().length > 0 : categoryTemplates.some((t) => t.id === selectedTemplateId))
  )
  const activeTemplateObj = !isCustomTitleMode
    ? categoryTemplates.find((t) => t.id === selectedTemplateId) || categoryTemplates[0]
    : null
  const isReadingMode = trackingType === 'reading' || (!activeTemplateObj && category.toLowerCase() === 'reading')

  const handleCategoryChange = (nextCatName: string) => {
    setCategory(nextCatName)
    setCustomTitle('')
    const catObj = catalog.find((c) => c.name === nextCatName)
    const firstTpl = catObj?.templates?.[0]
    if (firstTpl) {
      setSelectedTemplateId(firstTpl.id)
      setTrackingType(firstTpl.trackingType || 'checkbox')
      setTargetCount(String(firstTpl.defaultTarget ?? 1))
      setTargetUnit(firstTpl.unit || '')
    } else {
      setSelectedTemplateId(catObj?.allowCustomTitle ? '__custom__' : '')
      setTrackingType('checkbox')
      setTargetCount('1')
      setTargetUnit('Times')
    }
  }

  const handleTemplateChange = (nextTplId: string) => {
    setSelectedTemplateId(nextTplId)
    if (nextTplId === '__custom__') {
      setTrackingType('checkbox')
      setTargetCount('1')
      setTargetUnit('Times')
      return
    }
    const tpl = categoryTemplates.find((t) => t.id === nextTplId)
    if (tpl) {
      setTrackingType(tpl.trackingType || 'checkbox')
      setTargetCount(String(tpl.defaultTarget ?? 1))
      setTargetUnit(tpl.unit || '')
    }
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setIsLoading(true)
    
    const formData = new FormData(e.currentTarget)
    formData.append('classId', classId)
    formData.set('daysOfWeek', JSON.stringify(daysOfWeek))
    
    const resolvedTitle = isCustomTitleMode
      ? customTitle.trim()
      : activeTemplateObj?.title || ''
    if (resolvedTitle) {
      formData.set('title', resolvedTitle)
    }

    // Apply tracking config from Admin template (or custom selection)
    if (isReadingMode) {
      formData.set('trackingType', 'counter')
      formData.set('target', (formData.get('readingTarget') || '1') as string)
      formData.set('unit', portionUnit)

      let resolvedBookId =
        readingSource === 'library' ? selectedBookId : readingSource === 'link' ? 'external' : 'quran'
      let uploadedTitle = ''

      if (readingSource === 'upload') {
        if (!uploadFile) {
          alert('Please select a file to upload.')
          setIsLoading(false)
          return
        }
        if (uploadFile.size > 4 * 1024 * 1024) {
          alert('File size must be 4 MB or less.')
          setIsLoading(false)
          return
        }
        const fileData = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader()
          reader.onload = () => resolve(String(reader.result || ''))
          reader.onerror = () => reject(new Error('Failed to read file'))
          reader.readAsDataURL(uploadFile)
        })
        uploadedTitle = uploadBookTitle.trim() || uploadFile.name.replace(/\.[^/.]+$/, '')
        const uploadRes = await fetch('/api/library', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: uploadedTitle,
            category: 'Reading',
            classId,
            fileName: uploadFile.name,
            mimeType: uploadFile.type || 'application/pdf',
            fileData,
          }),
        })
        const uploadJson = await uploadRes.json()
        if (!uploadJson.success || !uploadJson.data?.id) {
          alert(uploadJson.message || 'Failed to upload file to class library')
          setIsLoading(false)
          return
        }
        resolvedBookId = uploadJson.data.id
      }

      formData.set('linkedBookId', resolvedBookId)
      if (readingSource === 'link') {
        formData.set('externalUrl', externalUrl.trim())
      }
      if (!formData.get('title')) {
        let bookName = 'Library Book'
        if (readingSource === 'upload') {
          bookName = uploadedTitle
        } else if (readingSource === 'library') {
          const foundBook = books?.find(b => b.id === selectedBookId)
          if (foundBook) bookName = foundBook.title
        } else if (readingSource === 'link') {
          bookName = 'External Book Reading'
        } else {
          bookName = 'Holy Quran Recitation'
        }
        formData.set('title', `${bookName} (${formData.get('readingTarget') || '1'} ${portionUnit} daily)`)
      }
    } else if (trackingType === 'prayer_5') {
      formData.set('trackingType', 'prayer_5')
      formData.set('target', '5')
      formData.set('unit', 'Prayers')
    } else if (trackingType === 'percentage') {
      formData.set('trackingType', 'percentage')
      formData.set('target', '0')
      formData.set('unit', '%')
    } else if (trackingType === 'counter') {
      formData.set('trackingType', 'counter')
      formData.set('target', targetCount || '1')
      formData.set('unit', targetUnit || 'Times')
    } else {
      formData.set('trackingType', 'checkbox')
      formData.set('target', activeTemplateObj?.defaultTarget ? String(activeTemplateObj.defaultTarget) : '1')
      formData.set('unit', activeTemplateObj?.unit || 'Times')
    }

    try {
      await createAssignment(formData)
      // Notify enrolled students of new assignment (fire & forget, non-blocking)
      const titleValue = (formData.get('title') as string) || category
      notifyStudentsNewAssignment(classId, titleValue, category).catch(() => {})
      router.refresh()
      setIsOpen(false)
      alert(`Assignment created successfully!`)
      setCustomTitle('')
      setUploadFile(null)
      setUploadBookTitle('')
      setDaysOfWeek([...ALL_WEEKDAYS])
    } catch (error: any) {
      console.error(error)
      alert(`Failed to create assignment: ${error.message || error}`)
    } finally {
      setIsLoading(false)
    }
  }

  const categories = catalog.map((c) => c.name)

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white dark:bg-gray-900 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl animate-in zoom-in-95 duration-200 max-h-[90vh] flex flex-col">
        
        {/* Modal Header */}
        <div className="bg-primary-900 p-6 text-white flex justify-between items-center shrink-0">
          <div>
            <h2 className="text-2xl font-bold font-arabic">Create Assignment</h2>
            <p className="text-primary-100 text-sm mt-1">Assign a new daily task</p>
          </div>
          <button 
            onClick={() => setIsOpen(false)}
            className="text-white/70 hover:text-white bg-white/10 hover:bg-white/20 p-2 rounded-full transition-colors"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>

        {/* Dynamic Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6 overflow-y-auto flex-1">
          {catalogLoaded && catalog.length === 0 ? (
            <div className="p-5 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/40 text-center space-y-2">
              <p className="text-sm font-bold text-amber-900 dark:text-amber-200">
                No Assignment Categories Available
              </p>
              <p className="text-xs text-amber-800/80 dark:text-amber-300/80 leading-relaxed">
                An administrator must create assignment categories and task titles in the Admin Dashboard before teachers can create assignments.
              </p>
            </div>
          ) : (
            <>
          {/* Step 1: Category Selection */}
          <div>
            <label className="block text-sm font-bold mb-2 opacity-80">Category</label>
            <select 
              name="category"
              value={category}
              onChange={(e) => handleCategoryChange(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-black/10 dark:border-white/10 bg-black/5 dark:bg-white/5 focus:ring-2 focus:ring-primary-500 outline-none transition-all font-medium appearance-none"
            >
              {categories.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>

          {/* Step 2: Task Title (Dropdown from Admin Catalog, or custom input if allowed) */}
          <div className="space-y-3">
            <label className="block text-sm font-bold opacity-80">Task Title</label>
            {categoryTemplates.length > 0 && (
              <select
                value={selectedTemplateId}
                onChange={(e) => handleTemplateChange(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-black/10 dark:border-white/10 bg-white dark:bg-black focus:ring-2 focus:ring-primary-500 outline-none transition-all font-semibold"
              >
                {categoryTemplates.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
                {allowCustom && (
                  <option value="__custom__">+ Enter Custom Task Title...</option>
                )}
              </select>
            )}

            {isCustomTitleMode && (
              <input
                type="text"
                name="title"
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                required
                placeholder="Enter custom task title..."
                className="w-full px-4 py-3 rounded-xl border border-black/10 dark:border-white/10 bg-white dark:bg-black focus:ring-2 focus:ring-primary-500 outline-none transition-all"
              />
            )}

            {!allowCustom && categoryTemplates.length === 0 && (
              <div className="px-3.5 py-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/40 text-xs font-semibold text-amber-800 dark:text-amber-300">
                No task titles have been added to this category by the Admin yet.
              </div>
            )}

            {activeTemplateObj && (
              <div className="px-3.5 py-2.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/40 text-xs font-bold text-emerald-800 dark:text-emerald-300">
                UI Mode:{' '}
                {activeTemplateObj.trackingType === 'counter'
                  ? `Target Number (${activeTemplateObj.defaultTarget} ${activeTemplateObj.unit || 'Times'})`
                  : activeTemplateObj.trackingType === 'percentage'
                    ? 'Percentage (100% → 0%)'
                    : activeTemplateObj.trackingType === 'prayer_5'
                      ? '5-Time Daily Prayer (Fajr–Isha)'
                      : activeTemplateObj.trackingType === 'reading'
                        ? 'Reading / Library Resource'
                        : 'Done / Not Done (Checkbox)'}
              </div>
            )}
          </div>

          {/* SPECIALIZED READING & QURAN CONFIGURATION */}
          {isReadingMode && (
            <div className="space-y-4 bg-emerald-50/50 dark:bg-emerald-950/20 p-4 rounded-2xl border border-emerald-500/20 animate-in slide-in-from-top-2">
              <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-300 font-bold text-sm">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 62v12m8-8H4" /></svg>
                <span>Reading / Scripture Source</span>
              </div>

              {/* Source Radio Buttons */}
              <div className="grid grid-cols-4 gap-2">
                <button
                  type="button"
                  onClick={() => setReadingSource('quran')}
                  className={`p-2 rounded-xl border text-left transition-all flex flex-col gap-1 ${readingSource === 'quran' ? 'border-emerald-600 bg-emerald-100/70 dark:bg-emerald-900/40 text-emerald-900 dark:text-emerald-200 font-bold' : 'border-black/5 dark:border-white/10 text-gray-600 dark:text-gray-400'}`}
                >
                  <span className="text-base">📖</span>
                  <span className="text-[11px] font-bold leading-tight">Quran</span>
                </button>
                <button
                  type="button"
                  onClick={() => setReadingSource('library')}
                  className={`p-2 rounded-xl border text-left transition-all flex flex-col gap-1 ${readingSource === 'library' ? 'border-emerald-600 bg-emerald-100/70 dark:bg-emerald-900/40 text-emerald-900 dark:text-emerald-200 font-bold' : 'border-black/5 dark:border-white/10 text-gray-600 dark:text-gray-400'}`}
                >
                  <span className="text-base">📚</span>
                  <span className="text-[11px] font-bold leading-tight">Library</span>
                </button>
                <button
                  type="button"
                  onClick={() => setReadingSource('upload')}
                  className={`p-2 rounded-xl border text-left transition-all flex flex-col gap-1 ${readingSource === 'upload' ? 'border-emerald-600 bg-emerald-100/70 dark:bg-emerald-900/40 text-emerald-900 dark:text-emerald-200 font-bold' : 'border-black/5 dark:border-white/10 text-gray-600 dark:text-gray-400'}`}
                >
                  <span className="text-base">📤</span>
                  <span className="text-[11px] font-bold leading-tight">Upload</span>
                </button>
                <button
                  type="button"
                  onClick={() => setReadingSource('link')}
                  className={`p-2 rounded-xl border text-left transition-all flex flex-col gap-1 ${readingSource === 'link' ? 'border-emerald-600 bg-emerald-100/70 dark:bg-emerald-900/40 text-emerald-900 dark:text-emerald-200 font-bold' : 'border-black/5 dark:border-white/10 text-gray-600 dark:text-gray-400'}`}
                >
                  <span className="text-base">🔗</span>
                  <span className="text-[11px] font-bold leading-tight">Link</span>
                </button>
              </div>

              {/* Upload File to Class Library */}
              {readingSource === 'upload' && (
                <div className="space-y-2.5">
                  <div>
                    <label className="block text-xs font-bold mb-1 opacity-80">Book / File Title</label>
                    <input
                      type="text"
                      value={uploadBookTitle}
                      onChange={e => setUploadBookTitle(e.target.value)}
                      placeholder="e.g. Riyad-us-Saliheen Chapter 1"
                      className="w-full px-3 py-2 rounded-xl border border-emerald-500/30 bg-white dark:bg-black text-xs font-medium outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold mb-1 opacity-80">Upload File (PDF / Doc / Image, max 4MB)</label>
                    <input
                      type="file"
                      accept=".pdf,.doc,.docx,.txt,.png,.jpg,.jpeg"
                      onChange={e => setUploadFile(e.target.files?.[0] || null)}
                      required
                      className="w-full text-xs file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-emerald-600 file:text-white hover:file:bg-emerald-700"
                    />
                    <p className="text-[10px] text-emerald-700 dark:text-emerald-400 mt-1">
                      Saved directly into the Class Library for your students.
                    </p>
                  </div>
                </div>
              )}

              {/* Library Book Dropdown */}
              {readingSource === 'library' && (
                <div>
                  <label className="block text-xs font-bold mb-1.5 opacity-80">Select Book from Library</label>
                  <select
                    value={selectedBookId}
                    onChange={e => setSelectedBookId(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-emerald-500/30 bg-white dark:bg-black text-xs font-medium outline-none"
                  >
                    {books && books.length > 0 ? (
                      books.map(b => (
                        <option key={b.id} value={b.id}>{b.title}</option>
                      ))
                    ) : (
                      <option value="" disabled>No books uploaded to class library yet</option>
                    )}
                  </select>
                </div>
              )}

              {/* External Book Link Input */}
              {readingSource === 'link' && (
                <div>
                  <label className="block text-xs font-bold mb-1.5 opacity-80">External Book / Document URL</label>
                  <input
                    type="url"
                    value={externalUrl}
                    onChange={e => setExternalUrl(e.target.value)}
                    required
                    placeholder="https://sunnah.com/riyadussalihin or Drive link..."
                    className="w-full px-3 py-2.5 rounded-xl border border-emerald-500/30 bg-white dark:bg-black text-xs font-medium outline-none"
                  />
                  <p className="text-[10px] text-emerald-700 dark:text-emerald-400 mt-1 leading-relaxed">Saves storage! Students open link online/offline and mark progress when done.</p>
                </div>
              )}

              {/* Portion Unit & Target Count */}
              <div className="grid grid-cols-2 gap-3 pt-2 border-t border-emerald-500/10">
                <div>
                  <label className="block text-xs font-bold mb-1.5 opacity-80">Portion Unit</label>
                  <select
                    value={portionUnit}
                    onChange={e => setPortionUnit(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-emerald-500/30 bg-white dark:bg-black text-xs font-medium outline-none"
                  >
                    <option value="Ayah">Ayah / Ayat</option>
                    <option value="Roba">Roba / Quarter</option>
                    <option value="Hadith">Hadith</option>
                    <option value="Page">Page(s)</option>
                    <option value="Chapter">Chapter</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1.5 opacity-80">Daily Portion Goal</label>
                  <input
                    type="number"
                    name="readingTarget"
                    defaultValue="1"
                    min="1"
                    required
                    className="w-full px-3 py-2.5 rounded-xl border border-emerald-500/30 bg-white dark:bg-black text-xs font-bold outline-none font-mono"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Step 3: Tracking Type Selector (Only shown for custom task titles, not Admin presets) */}
          {isCustomTitleMode && !isReadingMode && (
            <div>
              <label className="block text-sm font-bold mb-3 opacity-80">How is this tracked?</label>
              <div className="grid grid-cols-3 gap-3">
                <label className={`cursor-pointer border-2 rounded-xl p-3 flex flex-col items-center text-center transition-all ${trackingType === 'counter' ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20 text-primary-700 dark:text-primary-400' : 'border-black/5 dark:border-white/5 hover:border-black/20'}`}>
                  <input type="radio" name="trackingType" value="counter" checked={trackingType === 'counter'} onChange={() => setTrackingType('counter')} className="hidden" />
                  <span className="text-2xl mb-1">🔢</span>
                  <span className="font-bold text-xs">Target Number</span>
                  <span className="text-[10px] opacity-60 mt-0.5">Has exact count</span>
                </label>
                <label className={`cursor-pointer border-2 rounded-xl p-3 flex flex-col items-center text-center transition-all ${trackingType === 'checkbox' ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20 text-primary-700 dark:text-primary-400' : 'border-black/5 dark:border-white/5 hover:border-black/20'}`}>
                  <input type="radio" name="trackingType" value="checkbox" checked={trackingType === 'checkbox'} onChange={() => setTrackingType('checkbox')} className="hidden" />
                  <span className="text-2xl mb-1">✅</span>
                  <span className="font-bold text-xs">Done / Not Done</span>
                  <span className="text-[10px] opacity-60 mt-0.5">Simple checkbox</span>
                </label>
                <label className={`cursor-pointer border-2 rounded-xl p-3 flex flex-col items-center text-center transition-all ${trackingType === 'percentage' ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20 text-primary-700 dark:text-primary-400' : 'border-black/5 dark:border-white/5 hover:border-black/20'}`}>
                  <input type="radio" name="trackingType" value="percentage" checked={trackingType === 'percentage'} onChange={() => setTrackingType('percentage')} className="hidden" />
                  <span className="text-2xl mb-1">📊</span>
                  <span className="font-bold text-xs">Percentage (%)</span>
                  <span className="text-[10px] opacity-60 mt-0.5">Reduce 100% → 0%</span>
                </label>
              </div>
            </div>
          )}

          {/* Step 4: Target Count & Unit (Shown for Target Number tasks - both Admin presets and custom) */}
          {trackingType === 'counter' && !isReadingMode && (
            <div className="grid grid-cols-2 gap-4 animate-in slide-in-from-top-2">
              <div>
                <label className="block text-sm font-bold mb-2 opacity-80">Target Count</label>
                <input 
                  type="number" 
                  name="target"
                  value={targetCount}
                  onChange={(e) => setTargetCount(e.target.value)}
                  required
                  min="1"
                  placeholder="e.g., 200"
                  className="w-full px-4 py-3 rounded-xl border border-black/10 dark:border-white/10 bg-white dark:bg-black focus:ring-2 focus:ring-primary-500 outline-none transition-all font-mono"
                />
              </div>
              <div>
                <label className="block text-sm font-bold mb-2 opacity-80">Unit</label>
                <input 
                  type="text" 
                  name="unit"
                  value={targetUnit}
                  onChange={(e) => setTargetUnit(e.target.value)}
                  required
                  placeholder={
                    category === 'Zikr' ? "Times" : 
                    category === 'Sport' ? "Minutes" : "Unit"
                  }
                  className="w-full px-4 py-3 rounded-xl border border-black/10 dark:border-white/10 bg-white dark:bg-black focus:ring-2 focus:ring-primary-500 outline-none transition-all"
                />
              </div>
            </div>
          )}

          {/* Step 5: Repeat Days */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="block text-sm font-bold opacity-80">Repeat Days</label>
              {daysOfWeek.length < 7 && (
                <button
                  type="button"
                  onClick={() => setDaysOfWeek([...ALL_WEEKDAYS])}
                  className="text-xs font-bold text-primary-600 hover:underline"
                >
                  Select All
                </button>
              )}
            </div>
            <div className="grid grid-cols-7 gap-1.5">
              {ALL_WEEKDAYS.map((day) => {
                const selected = daysOfWeek.includes(day)
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => toggleDay(day)}
                    className={`py-2 rounded-xl text-xs font-bold border transition-all ${
                      selected
                        ? 'bg-primary-600 text-white border-primary-600 shadow-sm'
                        : 'bg-black/5 dark:bg-white/5 text-gray-500 border-black/10 dark:border-white/10 hover:border-primary-400'
                    }`}
                  >
                    {day}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Submit */}
          <div className="pt-4 border-t border-black/5 dark:border-white/5">
            <button 
              type="submit" 
              disabled={isLoading || !hasValidSelection}
              className="w-full bg-primary-600 hover:bg-primary-700 text-white font-bold py-4 rounded-xl transition-all hover:shadow-lg hover:-translate-y-0.5 disabled:opacity-70 disabled:hover:translate-y-0 flex items-center justify-center gap-2"
            >
              {isLoading ? (
                <>
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                  Creating...
                </>
              ) : (
                <>
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
                  Create Assignment
                </>
              )}
            </button>
            <p className="text-center text-xs opacity-60 mt-3 font-medium text-primary-600 dark:text-primary-400">
              {daysOfWeek.length === 7
                ? 'This assignment will automatically repeat daily.'
                : `Repeats weekly on: ${formatDaysOfWeek(daysOfWeek)}`}
            </p>
          </div>
            </>
          )}

        </form>
      </div>
    </div>
  )
}
