import './noteContent.css'
import { sanitizeNoteHtml } from '../utils/sanitize'

// Note ka HTML screen par dikhata hai. dangerouslySetInnerHTML se pehle HAMESHA sanitize
export default function NoteContent({ html }) {
  return (
    <div
      className="note-content text-sm"
      dangerouslySetInnerHTML={{ __html: sanitizeNoteHtml(html) }}
    />
  )
}
