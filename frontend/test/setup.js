import '@testing-library/jest-dom'
import { TextDecoder, TextEncoder } from 'node:util'

// jsdom mein TextEncoder nahi hota (password ki byte length ke liye chahiye)
Object.assign(global, { TextEncoder, TextDecoder })

// Tiptap (ProseMirror) ko jsdom mein yeh browser functions chahiye hote hain
const emptyRects = () => ({ length: 0, item: () => null, [Symbol.iterator]: function* () {} })
const emptyRect = () => ({ x: 0, y: 0, width: 0, height: 0, top: 0, left: 0, bottom: 0, right: 0, toJSON() {} })
Range.prototype.getClientRects = emptyRects
Range.prototype.getBoundingClientRect = emptyRect
Element.prototype.getClientRects = Element.prototype.getClientRects || emptyRects
document.elementFromPoint = () => null

beforeEach(() => {
  localStorage.clear()
})

afterEach(() => {
  jest.restoreAllMocks()
})
