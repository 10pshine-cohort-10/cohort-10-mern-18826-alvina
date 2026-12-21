export const MAX_TITLE_LENGTH = 200
// Backend 1,000,000 characters tak maanta hai, lekin express.json ki default body limit ~100 KB hai.
// Isliye yahan 90,000 characters aur 100,000 bytes rakhe hain taake request 413 (Payload Too Large) se na toote
export const MAX_CONTENT_LENGTH = 90000
export const MAX_BODY_BYTES = 100000

export const validateNote = ({ title, content }) => {
  const errors = []
  const trimmedTitle = title.trim()

  if (!trimmedTitle) errors.push('Title is required')
  else if (trimmedTitle.length > MAX_TITLE_LENGTH) errors.push(`Title must be at most ${MAX_TITLE_LENGTH} characters`)

  const bytes = new TextEncoder().encode(JSON.stringify({ title: trimmedTitle, content })).length
  if (content.length > MAX_CONTENT_LENGTH || bytes > MAX_BODY_BYTES) {
    errors.push('This note is too long. Please shorten it')
  }

  return errors
}