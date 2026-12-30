import { validateLogin, validateRegister } from '../../src/utils/validators'

const goodLogin = { email: 'alice@example.com', password: 'secret' }
const goodRegister = { name: 'Alice', email: 'alice@example.com', password: 'Secret123', confirmPassword: 'Secret123' }

describe('validateLogin', () => {
  it('accepts a valid email and any non-empty password', () => {
    expect(validateLogin(goodLogin)).toEqual([])
  })

  it('does not apply the 8 character minimum (the backend allows short passwords on login)', () => {
    expect(validateLogin({ ...goodLogin, password: 'abc' })).toEqual([])
  })

  it('requires a password', () => {
    expect(validateLogin({ ...goodLogin, password: '' })).toEqual(['Password is required'])
  })

  it('rejects a password longer than 72 bytes, even if it has fewer than 72 characters', () => {
    expect(validateLogin({ ...goodLogin, password: 'a'.repeat(72) })).toEqual([])
    expect(validateLogin({ ...goodLogin, password: 'a'.repeat(73) })).toEqual(['Password is too long (72 bytes at most)'])
    expect(validateLogin({ ...goodLogin, password: 'é'.repeat(40) })).toEqual(['Password is too long (72 bytes at most)'])
  })

  it('reports an invalid email and a missing password together', () => {
    expect(validateLogin({ email: 'nope', password: '' })).toEqual(['Enter a valid email address', 'Password is required'])
  })
})

describe('validateRegister', () => {
  it('accepts valid details', () => {
    expect(validateRegister(goodRegister)).toEqual([])
  })

  it('requires a name of 2 to 100 characters (spaces around it do not count)', () => {
    expect(validateRegister({ ...goodRegister, name: 'A' })).toContain('Name must be 2 to 100 characters')
    expect(validateRegister({ ...goodRegister, name: '   ' })).toContain('Name must be 2 to 100 characters')
    expect(validateRegister({ ...goodRegister, name: 'a'.repeat(101) })).toContain('Name must be 2 to 100 characters')
    expect(validateRegister({ ...goodRegister, name: '  Al  ' })).toEqual([])
  })

  it('requires at least 8 characters for the password', () => {
    const errors = validateRegister({ ...goodRegister, password: 'short', confirmPassword: 'short' })
    expect(errors).toEqual(['Password must be at least 8 characters'])
  })

  it('rejects a password longer than 72 bytes', () => {
    const long = 'a'.repeat(73)
    expect(validateRegister({ ...goodRegister, password: long, confirmPassword: long })).toEqual([
      'Password is too long (72 bytes at most)',
    ])
  })

  it('requires the confirmation to match', () => {
    expect(validateRegister({ ...goodRegister, confirmPassword: 'Different1' })).toEqual(['Passwords do not match'])
  })

  it('collects every problem at once', () => {
    const errors = validateRegister({ name: 'A', email: 'bad', password: '123', confirmPassword: '456' })
    expect(errors).toEqual([
      'Name must be 2 to 100 characters',
      'Enter a valid email address',
      'Password must be at least 8 characters',
      'Passwords do not match',
    ])
  })
})

describe('email rules (same as the backend)', () => {
  const isValid = (email) => validateLogin({ email, password: 'x' }).length === 0

  it.each([
    ['alice@example.com'],
    ['Alice@Example.COM'],
    ['  alice+tag@example.co.uk  '],
    ["o'brien@example.com"],
    ['first.last@sub.example.org'],
  ])('accepts %s', (email) => {
    expect(isValid(email)).toBe(true)
  })

  it.each([
    [''],
    ['plain'],
    ['a@b'],
    ['a@b.c'],
    ['a@example..com'],
    ['a@.com'],
    ['a..b@example.com'],
    ['.a@example.com'],
    ['a@@example.com'],
  ])('rejects "%s"', (email) => {
    expect(isValid(email)).toBe(false)
  })

  it('lowercases before checking, like the backend (Kelvin sign becomes k)', () => {
    expect(isValid('\u212Aate@example.com')).toBe(true)
  })

  it('rejects an email longer than 255 characters', () => {
    expect(isValid(`${'a'.repeat(250)}@example.com`)).toBe(false)
  })

  it('stays fast on a hostile, very long input', () => {
    const hostile = `a@${'a.'.repeat(64000)}@`
    const start = performance.now()

    expect(isValid(hostile)).toBe(false)
    expect(performance.now() - start).toBeLessThan(50)
  })

  it('uses the same email rule on the register form', () => {
    expect(validateRegister({ ...goodRegister, email: 'a@example..com' })).toEqual(['Enter a valid email address'])
  })
})
