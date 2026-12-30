import { useState } from 'react'
import Button from './Button'
import FormError from './FormError'
import RichTextEditor from './RichTextEditor'
import TextField from './TextField'
import { validateNote } from '../utils/noteValidators'

// Naya note banane aur purana edit karne ka ek hi form. note na ho to "naya note"
export default function NoteForm({ note, onSubmit, onCancel, onSavingChange, titleRef }) {
  const [title, setTitle] = useState(note?.title ?? '')
  const [content, setContent] = useState(note?.content ?? '')
  const [errors, setErrors] = useState([])
  const [saving, setSaving] = useState(false)
  const isEdit = Boolean(note)

  const handleSubmit = async (event) => {
    event.preventDefault()

    const problems = validateNote({ title, content })
    if (problems.length > 0) {
      setErrors(problems)
      return
    }

    setErrors([])
    setSaving(true)
    onSavingChange?.(true)
    try {
      await onSubmit({ title: title.trim(), content })
      // Kamyab: parent form band kar deta hai
      setSaving(false)
      onSavingChange?.(false)
    } catch (err) {
      setErrors(err.errors?.length ? err.errors : [err.message])
      setSaving(false)
      onSavingChange?.(false)
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      aria-label={isEdit ? 'Edit note' : 'New note'}
      className="rounded-xl border border-[#dfe2da] bg-[#fffdf8] p-5 sm:p-6"
    >
      <h3 className="text-base font-semibold">{isEdit ? 'Edit note' : 'New note'}</h3>

      <FormError errors={errors} />

      <TextField
        ref={titleRef}
        id={isEdit ? `note-title-${note.id}` : 'note-title'}
        name="title"
        type="text"
        label="Title"
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        disabled={saving}
      />

      <p className="mb-1.5 mt-4 text-sm font-medium text-[#3f463f]">Content</p>
      <RichTextEditor value={content} onChange={setContent} disabled={saving} />

      <div className="mt-4 flex gap-2">
        <Button type="submit" disabled={saving}>
          {saving ? 'Saving...' : 'Save note'}
        </Button>
        <Button type="button" variant="secondary" onClick={onCancel} disabled={saving}>
          Cancel
        </Button>
      </div>
    </form>
  )
}
