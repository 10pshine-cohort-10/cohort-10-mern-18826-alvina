// Backend (zod .email()) jaisa hi rule: khaali domain label (a@b..com) ya bina dot ka domain rad hota hai
const EMAIL_REGEX =
  /^(?!\.)(?!.*\.\.)([A-Za-z0-9_'+\-.]*)[A-Za-z0-9_+-]@([A-Za-z0-9][A-Za-z0-9-]*\.)+[A-Za-z]{2,}$/

// Database ke email column (VARCHAR 255) jitna. Regex se PEHLE check hota hai,
// taake bahut lambi input par regex der tak na chale
const MAX_EMAIL_LENGTH = 255

// bcrypt sirf 72 bytes dekhta hai (characters nahi), backend login par bhi yahi limit lagata hai
const MAX_PASSWORD_BYTES = 72
const byteLength = (value) => new TextEncoder().encode(value).length

const isValidEmail = (value) => {
  // Backend pehle trim aur lowercase karta hai, phir format dekhta hai. Yahan bhi wahi tarteeb
  const email = value.trim().toLowerCase()
  return email.length <= MAX_EMAIL_LENGTH && EMAIL_REGEX.test(email)
}

export const validateLogin = ({ email, password }) => {
  const errors = []
  if (!isValidEmail(email)) errors.push('Enter a valid email address')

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
  if (!isValidEmail(email)) errors.push('Enter a valid email address')

  if (password.length < 8) {
    errors.push('Password must be at least 8 characters')
  } else if (byteLength(password) > MAX_PASSWORD_BYTES) {
    errors.push('Password is too long (72 bytes at most)')
  }

  if (password !== confirmPassword) errors.push('Passwords do not match')
  return errors
}