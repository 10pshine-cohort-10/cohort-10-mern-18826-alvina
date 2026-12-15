// Backend jaise hi rules: server par bhi check hota hai, yahan sirf jaldi feedback ke liye
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

// bcrypt sirf 72 bytes dekhta hai (characters nahi), backend login par bhi yahi limit lagata hai
const MAX_PASSWORD_BYTES = 72
const byteLength = (value) => new TextEncoder().encode(value).length

export const validateLogin = ({ email, password }) => {
  const errors = []
  if (!EMAIL_REGEX.test(email.trim())) errors.push('Enter a valid email address')

  if (!password) {
    errors.push('Password is required')
  } else if (byteLength(password) > MAX_PASSWORD_BYTES) {
    errors.push('Password is too long (72 bytes at most)')
  }
  // Yahan 8 characters ka minimum nahi: backend login par chhote password bhi allow karta hai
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
  } else if (byteLength(password) > MAX_PASSWORD_BYTES) {
    errors.push('Password is too long (72 bytes at most)')
  }

  if (password !== confirmPassword) errors.push('Passwords do not match')
  return errors
}