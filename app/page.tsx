'use client'

import { useState } from 'react'

function ChevronIcon({ open }: { open: boolean }) {
  return (
    <svg
      className={`w-3.5 h-3.5 transition-transform duration-300 ${open ? 'rotate-180' : ''}`}
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
    >
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 9l-7 7-7-7" />
    </svg>
  )
}

function SectionCard({
  children,
  accent = 'indigo',
}: {
  children: React.ReactNode
  accent?: 'indigo' | 'violet' | 'amber' | 'slate' | 'emerald' | 'rose'
}) {
  const borders: Record<string, string> = {
    indigo: 'border-indigo-200 shadow-indigo-100',
    violet: 'border-violet-200 shadow-violet-100',
    amber: 'border-amber-200 shadow-amber-100',
    slate: 'border-slate-200 shadow-slate-100',
    emerald: 'border-emerald-200 shadow-emerald-100',
    rose: 'border-rose-200 shadow-rose-100',
  }
  return (
    <div className={`bg-white rounded-2xl border shadow-md ${borders[accent]} overflow-hidden`}>
      {children}
    </div>
  )
}

function SectionHeader({
  icon,
  accent = 'indigo',
  title,
  subtitle,
  right,
  collapsible,
  open,
  onToggle,
}: {
  icon: React.ReactNode
  accent?: 'indigo' | 'violet' | 'amber' | 'slate' | 'emerald' | 'rose'
  title: string
  subtitle?: string
  right?: React.ReactNode
  collapsible?: boolean
  open?: boolean
  onToggle?: () => void
}) {
  const iconBg: Record<string, string> = {
    indigo: 'from-indigo-400 to-blue-500',
    violet: 'from-violet-400 to-purple-600',
    amber: 'from-amber-400 to-orange-500',
    slate: 'from-slate-400 to-slate-600',
    emerald: 'from-emerald-400 to-teal-500',
    rose: 'from-rose-400 to-pink-500',
  }

  const content = (
    <div className="flex items-center justify-between px-5 py-4">
      <div className="flex items-center gap-3">
        <div className={`w-8 h-8 rounded-xl bg-gradient-to-br ${iconBg[accent]} flex items-center justify-center shadow-sm`}>
          {icon}
        </div>
        <div>
          <span className="font-semibold text-slate-800 text-sm">{title}</span>
          {subtitle && <span className="ml-2 text-xs text-slate-400">{subtitle}</span>}
        </div>
        {collapsible && (
          <span className="ml-1 text-slate-400">
            <ChevronIcon open={open ?? false} />
          </span>
        )}
      </div>
      {right && <div>{right}</div>}
    </div>
  )

  if (collapsible) {
    return (
      <div className="flex items-center border-b border-slate-100 hover:bg-slate-50 transition-colors">
        <button onClick={onToggle} className="flex-1 text-left">
          {content}
        </button>
        {right && <div className="pr-5">{right}</div>}
      </div>
    )
  }

  return (
    <div className="flex items-center border-b border-slate-100">
      <div className="flex-1">{content}</div>
      {right && <div className="pr-5">{right}</div>}
    </div>
  )
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <button
      onClick={() => {
        navigator.clipboard.writeText(text)
        setCopied(true)
        setTimeout(() => setCopied(false), 2000)
      }}
      className="flex items-center gap-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 transition-colors"
    >
      {copied ? (
        <>
          <svg className="w-3 h-3 text-emerald-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
          </svg>
          Copied!
        </>
      ) : (
        <>
          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
          </svg>
          Copy
        </>
      )}
    </button>
  )
}

export default function Home() {
  const [jobDescription, setJobDescription] = useState('')
  const [resume, setResume] = useState('')
  const [extraInfo, setExtraInfo] = useState('')
  const [latex, setLatex] = useState<string | null>(null)
  const [notes, setNotes] = useState<string | null>(null)
  const [pdfUrl, setPdfUrl] = useState<string | null>(null)
  const [coverLetter, setCoverLetter] = useState<string | null>(null)
  const [feedback, setFeedback] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notesOpen, setNotesOpen] = useState(false)
  const [latexOpen, setLatexOpen] = useState(false)

  const generate = async (body: object) => {
    setLoading(true)
    setError(null)
    try {
      const response = await fetch('/api/tailor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      if (!response.ok) {
        const { error: msg } = await response.json()
        throw new Error(msg || 'Failed to generate CV')
      }
      const { latex: newLatex, notes: newNotes, pdf, coverLetter: newCoverLetter } = await response.json()
      setLatex(newLatex)
      setNotes(newNotes)
      setCoverLetter(newCoverLetter ?? null)
      setFeedback('')
      setNotesOpen(false)
      setLatexOpen(false)
      if (pdf) {
        const blob = new Blob([Uint8Array.from(atob(pdf), (c) => c.charCodeAt(0))], { type: 'application/pdf' })
        if (pdfUrl) URL.revokeObjectURL(pdfUrl)
        setPdfUrl(URL.createObjectURL(blob))
      } else {
        setPdfUrl(null)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = (e: React.SyntheticEvent) => {
    e.preventDefault()
    setLatex(null); setNotes(null); setPdfUrl(null); setCoverLetter(null)
    generate({ jobDescription, resume, extraInfo })
  }

  const handleFeedback = (e: React.SyntheticEvent) => {
    e.preventDefault()
    if (!feedback.trim() || !latex) return
    generate({ jobDescription, resume, extraInfo, feedback, previousLatex: latex })
  }

  const hasOutput = latex || notes || pdfUrl || coverLetter

  return (
    <div className="min-h-screen bg-slate-950 relative overflow-x-hidden">
      {/* Decorative background blobs */}
      <div className="pointer-events-none select-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -left-40 w-[600px] h-[600px] rounded-full bg-indigo-600/20 blur-3xl" />
        <div className="absolute top-1/3 -right-60 w-[500px] h-[500px] rounded-full bg-violet-600/15 blur-3xl" />
        <div className="absolute bottom-0 left-1/3 w-[400px] h-[400px] rounded-full bg-pink-600/10 blur-3xl" />
      </div>

      {/* Header */}
      <header className="relative border-b border-white/5 backdrop-blur-sm px-6 py-4">
        <div className="max-w-5xl mx-auto flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-500 via-violet-500 to-pink-500 flex items-center justify-center shadow-lg shadow-indigo-500/30">
            <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </div>
          <span className="text-white font-bold tracking-tight text-lg">ClairoCV</span>
          <span className="ml-1 text-xs font-semibold px-2.5 py-0.5 rounded-full bg-gradient-to-r from-indigo-500/20 to-violet-500/20 text-indigo-300 border border-indigo-500/20">
            AI
          </span>
        </div>
      </header>

      <div className="relative max-w-5xl mx-auto px-6 py-14">
        {/* Hero */}
        <div className="text-center mb-14">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-1.5 text-xs text-slate-400 mb-6">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            Powered by Groq + Llama 3.3
          </div>
          <h1 className="text-5xl sm:text-6xl font-extrabold tracking-tight text-white mb-5 leading-tight">
            Your CV,{' '}
            <span className="bg-gradient-to-r from-indigo-400 via-violet-400 to-pink-400 bg-clip-text text-transparent">
              perfectly tailored
            </span>
          </h1>
          <p className="text-slate-400 text-lg max-w-lg mx-auto leading-relaxed">
            Drop in a job description and your background — walk away with a tailored CV and cover letter.
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {[
              { label: 'Job Description', value: jobDescription, set: setJobDescription, placeholder: 'Paste the full job description here...', required: true },
              { label: 'Your Current Resume', value: resume, set: setResume, placeholder: 'Paste your existing resume as plain text...', required: true },
            ].map(({ label, value, set, placeholder, required }) => (
              <div key={label}>
                <label className="block text-sm font-medium text-slate-300 mb-2">
                  {label} {required && <span className="text-indigo-400">*</span>}
                </label>
                <textarea
                  required={required}
                  rows={10}
                  placeholder={placeholder}
                  value={value}
                  onChange={(e) => set(e.target.value)}
                  className="w-full rounded-xl bg-white/5 border border-white/10 px-4 py-3 text-sm text-slate-100 placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/60 focus:border-indigo-500/50 resize-y transition-all backdrop-blur-sm"
                />
              </div>
            ))}
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">
              Additional Experience, Skills &amp; Info
              <span className="ml-2 text-xs text-slate-500 font-normal">optional</span>
            </label>
            <textarea
              rows={4}
              placeholder="Any extra experience, projects, skills, or achievements not in your resume..."
              value={extraInfo}
              onChange={(e) => setExtraInfo(e.target.value)}
              className="w-full rounded-xl bg-white/5 border border-white/10 px-4 py-3 text-sm text-slate-100 placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/60 focus:border-indigo-500/50 resize-y transition-all"
            />
          </div>

          {error && (
            <div className="rounded-xl bg-rose-950/50 border border-rose-800/60 px-4 py-3 text-sm text-rose-400">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-gradient-to-r from-indigo-600 via-violet-600 to-pink-600 hover:from-indigo-500 hover:via-violet-500 hover:to-pink-500 px-6 py-4 text-sm font-bold text-white transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-xl shadow-indigo-500/25 hover:shadow-indigo-500/40 hover:-translate-y-0.5 active:translate-y-0"
          >
            {loading ? (
              <span className="flex items-center justify-center gap-2">
                <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                Generating your CV &amp; cover letter…
              </span>
            ) : (
              'Generate Tailored CV →'
            )}
          </button>
        </form>

        {/* Output */}
        {hasOutput && (
          <div className="mt-16 space-y-4">
            <div className="flex items-center gap-4 mb-8">
              <div className="flex-1 h-px bg-gradient-to-r from-transparent via-slate-700 to-transparent" />
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-widest">Results</span>
              <div className="flex-1 h-px bg-gradient-to-r from-transparent via-slate-700 to-transparent" />
            </div>

            {/* CV Preview + Cover Letter — side by side */}
            {(pdfUrl || coverLetter) && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
                {pdfUrl && (
                  <SectionCard accent="indigo">
                    <SectionHeader
                      accent="indigo"
                      title="CV Preview"
                      icon={
                        <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                        </svg>
                      }
                      right={
                        <a
                          href={pdfUrl}
                          download="tailored-cv.pdf"
                          className="flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 px-3 py-1.5 text-xs font-semibold text-white transition-all shadow-sm"
                        >
                          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                          </svg>
                          Download PDF
                        </a>
                      }
                    />
                    <iframe src={pdfUrl} className="w-full" style={{ height: '700px' }} title="CV Preview" />
                  </SectionCard>
                )}

                {coverLetter && (
                  <SectionCard accent="violet">
                    <SectionHeader
                      accent="violet"
                      title="Cover Letter"
                      icon={
                        <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                        </svg>
                      }
                      right={<CopyButton text={coverLetter} />}
                    />
                    <div className="px-5 py-4 text-sm text-slate-700 whitespace-pre-wrap leading-relaxed overflow-y-auto" style={{ maxHeight: '700px' }}>
                      {coverLetter}
                    </div>
                  </SectionCard>
                )}
              </div>
            )}

            {/* Tailoring Notes — collapsible */}
            {notes && (
              <SectionCard accent="amber">
                <SectionHeader
                  accent="amber"
                  collapsible
                  open={notesOpen}
                  onToggle={() => setNotesOpen((o) => !o)}
                  title="Tailoring Notes"
                  subtitle="what the AI changed and why"
                  icon={
                    <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  }
                />
                {notesOpen && (
                  <div className="px-5 py-4 bg-amber-50/50">
                    <p className="whitespace-pre-wrap text-sm text-slate-700 leading-relaxed">{notes}</p>
                  </div>
                )}
              </SectionCard>
            )}

            {/* LaTeX — collapsible */}
            {latex && (
              <SectionCard accent="slate">
                <SectionHeader
                  accent="slate"
                  collapsible
                  open={latexOpen}
                  onToggle={() => setLatexOpen((o) => !o)}
                  title="LaTeX Source"
                  subtitle="raw output"
                  icon={
                    <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
                    </svg>
                  }
                  right={<CopyButton text={latex} />}
                />
                {latexOpen && (
                  <pre className="px-5 py-4 text-xs text-slate-600 font-mono overflow-x-auto whitespace-pre-wrap break-words leading-relaxed bg-slate-50">
                    {latex}
                  </pre>
                )}
              </SectionCard>
            )}

            {/* Feedback */}
            {latex && (
              <SectionCard accent="emerald">
                <form onSubmit={handleFeedback}>
                  <SectionHeader
                    accent="emerald"
                    title="Refine with Feedback"
                    subtitle="regenerate with changes"
                    icon={
                      <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                      </svg>
                    }
                  />
                  <div className="px-5 py-4 space-y-3">
                    <textarea
                      rows={3}
                      placeholder="e.g. Make the tutoring role sound more professional, or remove the RSA certification"
                      value={feedback}
                      onChange={(e) => setFeedback(e.target.value)}
                      className="w-full rounded-xl bg-slate-50 border border-slate-200 px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-400 focus:border-transparent resize-y transition-all"
                    />
                    <button
                      type="submit"
                      disabled={loading || !feedback.trim()}
                      className="w-full rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 px-6 py-3 text-sm font-bold text-white transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-emerald-500/20"
                    >
                      {loading ? 'Regenerating…' : 'Regenerate with Feedback →'}
                    </button>
                  </div>
                </form>
              </SectionCard>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
