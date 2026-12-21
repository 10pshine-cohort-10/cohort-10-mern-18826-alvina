import { useState } from 'react'
import NoteContent from './NoteContent'
import { excerpt, htmlToText } from '../utils/sanitize'

const PREVIEW_LENGTH = 140

// Formatting wale notes (list, heading waghera) ke liye "Show full note" bhi chahiye
const HAS_FORMATTING = /<(ul|ol|h[1-3]|blockquote|pre|a|strong|b|em|i|u|s|code|br)[\s/>]|<\/p>\s*<p[\s>]/i

export default function NoteCard({ note, onEdit, onDelete }) {
  const [expanded, setExpanded] = useState(false)
  const preview = excerpt(note.content, PREVIEW_LENGTH)
  const canExpand = htmlToText(note.content).length > PREVIEW_LENGTH || HAS_FORMATTING.test(note.content)
  const updated = new Date(note.updatedAt)

  return (
    <article
      className="relative min-h-52 rotate-[0.4deg] rounded-sm border border-[#ddd8b8] bg-[#fff3a6] p-5 pt-7 shadow-[7px_9px_18px_rgba(84,77,43,0.16)] transition-transform hover:-translate-y-1 hover:rotate-0"
      aria-label={note.title}
    >
      <span
        aria-hidden="true"
        className="absolute -left-2 top-5 h-5 w-5 rounded-full border-2 border-[#a83a30] bg-[#df6250] shadow-[2px_3px_5px_rgba(0,0,0,0.28)]"
      >
        <span className="absolute -left-1 top-3 h-7 w-1.5 rounded-full bg-[#8f3028] shadow-sm"></span>
      </span>

      <div className="flex items-start justify-between gap-3 border-b border-[#d9cf8e]/70 pb-3">
        <div className="min-w-0">
          <h3 className="font-display break-words text-xl font-bold text-[#403a24]">{note.title}</h3>
          {!Number.isNaN(updated.getTime()) && (
            <time dateTime={note.updatedAt} className="mt-1 block text-xs text-[#777052]">
              Updated {updated.toLocaleString()}
            </time>
          )}
        </div>
        <div className="flex shrink-0 gap-2">
          <button type="button" onClick={() => onEdit(note)} aria-label={`Edit ${note.title}`} className="rounded px-2 py-1 text-xs font-semibold text-[#5c552f] hover:bg-[#eadb82]">
            Edit
          </button>
          <button type="button" onClick={() => onDelete(note)} aria-label={`Delete ${note.title}`} className="rounded px-2 py-1 text-xs font-semibold text-[#8d3d31] hover:bg-[#eadb82]">
            Delete
          </button>
        </div>
      </div>

      <div className="mt-4 text-[#4f4b35]">
        {expanded ? (
          <NoteContent html={note.content} />
        ) : (
          preview && <p className="break-words text-sm text-[#4b524b]">{preview}</p>
        )}
      </div>

      {canExpand && (
        <button
          type="button"
          onClick={() => setExpanded((value) => !value)}
          aria-expanded={expanded}
          className="mt-2 text-sm font-medium text-[#2f5139] hover:underline"
        >
          {expanded ? 'Show less' : 'Show full note'}
        </button>
      )}
    </article>
  )
}
