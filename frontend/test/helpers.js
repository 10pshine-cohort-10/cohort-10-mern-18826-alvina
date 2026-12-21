// Tests ke liye mil-jul kar istemal hone wali cheezein: nakli backend, nakli jawab, nakli notes

export const user = { id: 1, name: 'Alvina', email: 'alvina@test.com', createdAt: '2026-01-01T00:00:00Z' }

const makeResponse = (status, body) => ({
  ok: status >= 200 && status < 300,
  status,
  json: () => Promise.resolve(body),
})

// Foran jawab dene wali fetch
export const json = (status, body) => Promise.resolve(makeResponse(status, body))

// Aisi fetch jiska jawab hum jab chahein tab dein (purane/late jawab test karne ke liye)
export const pendingFetch = () => {
  let finish
  const promise = new Promise((resolve) => {
    finish = (status, body) => resolve(makeResponse(status, body))
  })
  return { promise, finish }
}

export const makeNote = (id, extra = {}) => ({
  id,
  title: `Note ${id}`,
  content: `<p>Body of note ${id}</p>`,
  createdAt: '2026-02-01T10:00:00Z',
  updatedAt: '2026-02-01T10:00:00Z',
  ...extra,
})

// Nakli backend: /auth/me aur /notes ke saare routes. overrides se kisi ek route ka jawab badal sakte hain
export const mockBackend = ({ notes = [], overrides = {} } = {}) => {
  const state = { notes: [...notes], calls: [], nextId: 100 }

  global.fetch = jest.fn((url, options = {}) => {
    const path = url.replace('http://localhost:5000', '')
    const method = options.method || 'GET'
    const body = options.body ? JSON.parse(options.body) : undefined
    state.calls.push({ method, path, body, headers: options.headers })

    const key = `${method} ${path.split('?')[0]}`
    if (overrides[key]) return overrides[key](state, { path, body })

    if (path === '/auth/me') return json(200, { user })

    if (method === 'GET' && path.startsWith('/notes?')) {
      const params = new URL(`http://x${path}`).searchParams
      const limit = Number(params.get('limit'))
      const offset = Number(params.get('offset'))
      return json(200, { notes: state.notes.slice(offset, offset + limit) })
    }

    if (method === 'POST' && path === '/notes') {
      const note = makeNote(state.nextId++, { ...body, updatedAt: '2026-03-01T10:00:00Z' })
      state.notes.unshift(note)
      return json(201, { note })
    }

    const match = path.match(/^\/notes\/(\d+)$/)
    if (match && method === 'PUT') {
      const id = Number(match[1])
      const note = makeNote(id, { ...body, updatedAt: '2026-03-02T10:00:00Z' })
      state.notes = [note, ...state.notes.filter((item) => item.id !== id)]
      return json(200, { note })
    }
    if (match && method === 'DELETE') {
      state.notes = state.notes.filter((item) => item.id !== Number(match[1]))
      return json(200, { message: 'Note deleted successfully' })
    }

    return json(404, { message: 'not found' })
  })

  return state
}

// Asli Tiptap editor ki jagah saada textarea (form aur list ke tests ke liye)
// Istemal: jest.mock('<path>/RichTextEditor', () => require('<path>/test/helpers').editorMock())
export const editorMock = () => {
  const React = require('react')
  return {
    __esModule: true,
    default: ({ value, onChange }) =>
      React.createElement('textarea', {
        'aria-label': 'Note content',
        value,
        onChange: (event) => onChange(event.target.value),
      }),
  }
}
