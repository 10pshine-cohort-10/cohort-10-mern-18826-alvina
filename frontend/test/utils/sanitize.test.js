import { excerpt, htmlToText, sanitizeNoteHtml } from '../../src/utils/sanitize'

describe('sanitizeNoteHtml', () => {
  it('keeps the formatting the editor and backend allow', () => {
    const html =
      '<h1>T</h1><h2>T</h2><h3>T</h3><p><strong>b</strong> <em>i</em> <u>u</u> <s>s</s> <code>c</code></p>' +
      '<ul><li>a</li></ul><ol><li>b</li></ol><blockquote>q</blockquote><pre>p</pre>'
    expect(sanitizeNoteHtml(html)).toBe(html)
  })

  it('removes scripts and their content', () => {
    expect(sanitizeNoteHtml('<p>hi</p><script>alert(1)</script>')).toBe('<p>hi</p>')
  })

  it('removes event handlers and tags that are not allowed', () => {
    const clean = sanitizeNoteHtml('<img src="x" onerror="alert(1)"><p onclick="alert(2)">text</p><iframe src="x"></iframe>')
    expect(clean).toBe('<p>text</p>')
  })

  it('removes horizontal rules and styles', () => {
    expect(sanitizeNoteHtml('<p style="color:red">a</p><hr>')).toBe('<p>a</p>')
  })

  it('keeps https and mailto links and makes them safe to open', () => {
    const container = document.createElement('div')
    container.innerHTML = sanitizeNoteHtml('<a href="https://example.com">site</a><a href="mailto:a@b.co">mail</a>')

    const [site, mail] = container.querySelectorAll('a')
    expect(site).toHaveAttribute('href', 'https://example.com')
    expect(site).toHaveAttribute('rel', 'noopener noreferrer')
    expect(site).toHaveAttribute('target', '_blank')
    expect(mail).toHaveAttribute('href', 'mailto:a@b.co')
  })

  it('drops javascript: and data: links', () => {
    const container = document.createElement('div')
    container.innerHTML = sanitizeNoteHtml('<a href="javascript:alert(1)">a</a><a href="data:text/html,x">b</a>')

    container.querySelectorAll('a').forEach((link) => expect(link).not.toHaveAttribute('href'))
    expect(container.innerHTML).not.toContain('javascript:')
  })

  it('returns an empty string for empty input', () => {
    expect(sanitizeNoteHtml('')).toBe('')
    expect(sanitizeNoteHtml(undefined)).toBe('')
    expect(sanitizeNoteHtml(null)).toBe('')
  })
})

describe('htmlToText', () => {
  it('returns the text only', () => {
    expect(htmlToText('<p>Hello <strong>world</strong></p>')).toBe('Hello world')
  })

  it('keeps words of different paragraphs apart', () => {
    expect(htmlToText('<p>first</p><p>second</p><ul><li>third</li></ul>')).toBe('first second third')
  })

  it('ignores scripts', () => {
    expect(htmlToText('<p>safe</p><script>evil()</script>')).toBe('safe')
  })

  it('collapses extra white space', () => {
    expect(htmlToText('<p>a   b\n\n c</p>')).toBe('a b c')
  })
})

describe('excerpt', () => {
  it('returns short text unchanged', () => {
    expect(excerpt('<p>short</p>', 20)).toBe('short')
  })

  it('cuts long text and adds "..."', () => {
    expect(excerpt(`<p>${'a'.repeat(30)}</p>`, 10)).toBe(`${'a'.repeat(10)}...`)
  })

  it('does not leave a space before the dots', () => {
    expect(excerpt('<p>hello world again</p>', 6)).toBe('hello...')
  })

  it('uses 140 characters by default', () => {
    const text = 'x'.repeat(200)
    expect(excerpt(`<p>${text}</p>`)).toBe(`${'x'.repeat(140)}...`)
  })
})
