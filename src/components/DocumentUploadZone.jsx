import { useRef, useState, useCallback } from 'react'
import { UploadCloud, FileText, X, Sparkles } from 'lucide-react'

const DEFAULT_ACCEPT = '.pdf,.docx,.xlsx'

function parseAcceptExtensions(accept) {
  return accept
    .split(',')
    .map((s) => s.trim().toLowerCase().replace(/^\./, ''))
    .filter(Boolean)
}

function fileMatchesAccept(file, accept) {
  const exts = parseAcceptExtensions(accept)
  const lower = file.name.toLowerCase()
  return exts.some((ext) => lower.endsWith(`.${ext}`))
}

function formatBytes(bytes) {
  if (bytes === 0) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`
}

export default function DocumentUploadZone({
  selectedFile,
  onFileSelect,
  disabled = false,
  accept = DEFAULT_ACCEPT,
  hint = 'ISO-ready formats for policy and registers'
}) {
  const inputRef = useRef(null)
  const [dragActive, setDragActive] = useState(false)
  const [localError, setLocalError] = useState('')

  const applyFile = useCallback(
    (file) => {
      setLocalError('')
      if (!file) {
        onFileSelect(null)
        return
      }
      if (!fileMatchesAccept(file, accept)) {
        setLocalError(`Use one of: ${accept.replace(/,/g, ', ')}`)
        return
      }
      onFileSelect(file)
    },
    [accept, onFileSelect]
  )

  const onInputChange = (e) => {
    const f = e.target.files?.[0]
    applyFile(f || null)
    e.target.value = ''
  }

  const onDragOver = (e) => {
    e.preventDefault()
    e.stopPropagation()
    if (!disabled) setDragActive(true)
  }

  const onDragLeave = (e) => {
    e.preventDefault()
    e.stopPropagation()
    if (!e.currentTarget.contains(e.relatedTarget)) setDragActive(false)
  }

  const onDrop = (e) => {
    e.preventDefault()
    e.stopPropagation()
    setDragActive(false)
    if (disabled) return
    const f = e.dataTransfer.files?.[0]
    if (f) applyFile(f)
  }

  const openPicker = () => {
    if (!disabled) inputRef.current?.click()
  }

  return (
    <div className="space-y-4">
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="sr-only"
        aria-hidden
        tabIndex={-1}
        onChange={onInputChange}
      />

      <button
        type="button"
        disabled={disabled}
        onClick={openPicker}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onDrop={onDrop}
        className={`
          group relative w-full overflow-hidden rounded-2xl border-2 border-dashed text-left transition-all duration-300 ease-out
          ${disabled ? 'cursor-not-allowed opacity-50 border-white/10' : 'cursor-pointer'}
          ${
            dragActive
              ? 'border-primary bg-primary/15 shadow-lg shadow-primary/20 scale-[1.01]'
              : 'border-primary/35 bg-gradient-to-b from-primary/[0.08] via-dark-800/40 to-dark-900/60 hover:border-primary/60 hover:from-primary/[0.12] hover:shadow-md hover:shadow-black/20'
          }
        `}
      >
        <div className="pointer-events-none absolute inset-0 opacity-30 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-primary/20 via-transparent to-transparent" />
        <div className="relative flex flex-col items-center justify-center px-6 py-12 sm:py-14">
          <div
            className={`
              mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border border-white/10 bg-dark-800/80 shadow-inner transition-transform duration-300
              ${dragActive ? 'scale-110 border-primary/40' : 'group-hover:scale-105 group-hover:border-primary/30'}
            `}
          >
            <UploadCloud
              className={`h-8 w-8 transition-colors ${dragActive ? 'text-primary-light' : 'text-primary group-hover:text-primary-light'}`}
              strokeWidth={1.5}
            />
          </div>
          <p className="text-center text-base font-semibold text-white sm:text-lg">
            {dragActive ? 'Release to upload' : 'Drop your file here'}
          </p>
          <p className="mt-2 text-center text-sm text-zinc-400">
            or <span className="text-primary-light underline decoration-primary/50 underline-offset-2">browse</span> from your device
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            {['PDF', 'DOCX', 'XLSX'].map((label) => (
              <span
                key={label}
                className="rounded-full border border-white/10 bg-dark-700/80 px-3 py-1 text-xs font-medium text-zinc-400"
              >
                {label}
              </span>
            ))}
          </div>
          <p className="mt-3 flex items-center gap-1.5 text-xs text-zinc-500">
            <Sparkles className="h-3.5 w-3.5 text-primary/80" />
            {hint}
          </p>
        </div>
      </button>

      {localError && <p className="text-sm text-danger">{localError}</p>}

      {selectedFile && (
        <div className="flex items-center gap-4 rounded-xl border border-success/25 bg-success/5 p-4 transition-all animate-fadeIn">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-success/15 text-success">
            <FileText className="h-6 w-6" strokeWidth={1.5} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate font-medium text-white">{selectedFile.name}</p>
            <p className="text-xs text-zinc-500">
              {selectedFile.type || 'Document'} · {formatBytes(selectedFile.size)}
            </p>
          </div>
          <button
            type="button"
            disabled={disabled}
            onClick={(e) => {
              e.stopPropagation()
              onFileSelect(null)
              setLocalError('')
            }}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-white/10 text-zinc-400 transition hover:border-danger/40 hover:bg-danger/10 hover:text-danger disabled:opacity-40"
            aria-label="Remove file"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      )}
    </div>
  )
}
