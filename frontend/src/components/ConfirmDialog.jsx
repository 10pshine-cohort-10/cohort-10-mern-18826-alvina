import { useRef } from 'react'
import Button from './Button'
import FormError from './FormError'
import AccessibleModal from './AccessibleModal'

// "Pakka delete karein?" wala dabba
export default function ConfirmDialog({ title, message, confirmLabel = 'Delete', busy, error, onConfirm, onCancel }) {
  const cancelRef = useRef(null)

  return (
    <AccessibleModal
      labelledBy="confirm-title"
      describedBy="confirm-message"
      initialFocusRef={cancelRef}
      onClose={onCancel}
      busy={busy}
      backdropClassName="bg-black/40"
      panelClassName="w-full max-w-sm rounded-lg border border-[#d9ddd9] bg-white p-6 shadow-lg"
    >
        <h2 id="confirm-title" className="text-lg font-semibold">
          {title}
        </h2>
        <p id="confirm-message" className="mt-2 text-sm text-[#6b726b]">
          {message}
        </p>

        <FormError errors={error ? [error] : []} />

        <div className="mt-5 flex justify-end gap-2">
          <Button ref={cancelRef} type="button" variant="secondary" onClick={onCancel} disabled={busy}>
            Cancel
          </Button>
          <Button type="button" variant="danger" onClick={onConfirm} disabled={busy}>
            {busy ? 'Deleting...' : confirmLabel}
          </Button>
        </div>
    </AccessibleModal>
  )
}
