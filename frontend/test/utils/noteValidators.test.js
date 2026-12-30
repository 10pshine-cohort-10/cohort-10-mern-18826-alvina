import { MAX_CONTENT_LENGTH, MAX_TITLE_LENGTH, validateNote } from '../../src/utils/noteValidators'

describe('validateNote', () => {
  it('accepts a title with some content, or a title alone', () => {
    expect(validateNote({ title: 'Shopping', content: '<p>milk</p>' })).toEqual([])
    expect(validateNote({ title: 'Shopping', content: '' })).toEqual([])
  })

  it('requires a title, and spaces alone do not count', () => {
    expect(validateNote({ title: '', content: '' })).toEqual(['Title is required'])
    expect(validateNote({ title: '    ', content: '' })).toEqual(['Title is required'])
  })

  it('allows a title of exactly 200 characters but not 201', () => {
    expect(validateNote({ title: 'a'.repeat(MAX_TITLE_LENGTH), content: '' })).toEqual([])
    expect(validateNote({ title: 'a'.repeat(MAX_TITLE_LENGTH + 1), content: '' })).toEqual([
      'Title must be at most 200 characters',
    ])
  })

  it('does not count spaces around the title', () => {
    expect(validateNote({ title: `  ${'a'.repeat(MAX_TITLE_LENGTH)}  `, content: '' })).toEqual([])
  })

  it('rejects content that is too long', () => {
    expect(validateNote({ title: 'ok', content: 'a'.repeat(MAX_CONTENT_LENGTH) })).toEqual([])
    expect(validateNote({ title: 'ok', content: 'a'.repeat(MAX_CONTENT_LENGTH + 1) })).toEqual([
      'This note is too long. Please shorten it',
    ])
  })

  it('reports a title problem and a content problem together', () => {
    expect(validateNote({ title: '', content: 'a'.repeat(MAX_CONTENT_LENGTH + 1) })).toHaveLength(2)
  })
})
