import DOMPurify from 'dompurify'

// Backend (sanitize-html) jo tags allow karta hai, bilkul wahi. Dobara safai isliye ke token localStorage mein hai,
// aur XSS ka sab se bada khatra yahi hai
const ALLOWED_TAGS = [
  'p', 'br', 'strong', 'b', 'em', 'i', 'u', 's',
  'ul', 'ol', 'li', 'blockquote', 'h1', 'h2', 'h3',
  'code', 'pre', 'a',
]
const ALLOWED_ATTR = ['href', 'target', 'rel']

// Links naye tab mein khulein aur page ka window access na milay
DOMPurify.addHook('afterSanitizeAttributes', (node) => {
  if (node.tagName === 'A') {
    node.setAttribute('rel', 'noopener noreferrer')
    if (node.getAttribute('href')) node.setAttribute('target', '_blank')
  }
})

export const sanitizeNoteHtml = (html) =>
  DOMPurify.sanitize(html || '', {
    ALLOWED_TAGS,
    ALLOWED_ATTR,
    ALLOWED_URI_REGEXP: /^(?:https?|mailto):/i, // javascript: jaise links nahi
  })

// Note ka sirf text (list mein chhota preview dikhane ke liye)
export const htmlToText = (html) => {
  const doc = new DOMParser().parseFromString(sanitizeNoteHtml(html), 'text/html')
  // Alag paragraphs ke beech space, taake alfaaz chipak na jayein
  doc.body.querySelectorAll('p, li, h1, h2, h3, blockquote, pre, br').forEach((el) => el.append(' '))
  return (doc.body.textContent || '').replace(/\s+/g, ' ').trim()
}

export const excerpt = (html, max = 140) => {
  const text = htmlToText(html)
  return text.length > max ? `${text.slice(0, max).trimEnd()}...` : text
}
