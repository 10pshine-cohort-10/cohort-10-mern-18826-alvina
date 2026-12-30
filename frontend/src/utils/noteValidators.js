export const MAX_TITLE_LENGTH = 200

// Backend 1,000,000 characters tak maanta hai, lekin express.json ki default body limit ~100 KB hai.
// Isliye yahan 90,000 rakha hai taake request kabhi 413 (Payload Too Large) se na tootay
export const MAX_CONTENT_LENGTH = 90000

export const validateNote = ({ title, content }) => {
  const errors = []
  const trimmedTitle = title.trim()

  if (!trimmedTitle) errors.push('Title is required')
  else if (trimmedTitle.length > MAX_TITLE_LENGTH) errors.push(`Title must be at most ${MAX_TITLE_LENGTH} characters`)

  if (content.length > MAX_CONTENT_LENGTH) errors.push('This note is too long. Please shorten it')
  return errors
}
