// Backend jaise hi rules: server par bhi check hota hai, yahan sirf jaldi feedback ke liye
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

// bcrypt sirf 72 bytes dekhta hai (characters nahi)
const byteLength = (value) => new TextEncoder().encode(value).length

export const validateLogin = ({ email, password }) => {
  const errors = []
  if (!EMAIL_REGEX.test(email.trim())) errors.push('Enter a valid email address')
  if (!password) errors.push('Password is required')
  return errors
}

export const validateRegister = ({ name, email, password, confirmPassword }) => {
  const errors = []
  const trimmedName = name.trim()

  if (trimmedName.length < 2 || trimmedName.length > 100) {
    errors.push('Name must be 2 to 100 characters')
  }
  if (!EMAIL_REGEX.test(email.trim())) errors.push('Enter a valid email address')

  if (password.length < 8) {
    errors.push('Password must be at least 8 characters')
  } else if (byteLength(password) > 72) {
    errors.push('Password is too long (72 bytes at most)')
  }

  if (password !== confirmPassword) errors.push('Passwords do not match')
  return errors
}
