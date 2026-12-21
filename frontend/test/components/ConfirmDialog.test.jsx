import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import ConfirmDialog from '../../src/components/ConfirmDialog'

const setup = (props = {}) => {
  const onConfirm = jest.fn()
  const onCancel = jest.fn()
  render(
    <ConfirmDialog title="Delete this note?" message="It will be gone." onConfirm={onConfirm} onCancel={onCancel} {...props} />
  )
  return { onConfirm, onCancel }
}

describe('ConfirmDialog', () => {
  it('is an accessible dialog with a title and a message', () => {
    setup()

    const dialog = screen.getByRole('dialog', { name: 'Delete this note?' })
    expect(dialog).toHaveAttribute('aria-modal', 'true')
    expect(dialog).toHaveAccessibleDescription('It will be gone.')
  })

  it('focuses Cancel first so that Enter cannot delete by accident', () => {
    setup()

    expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus()
  })

  it('confirms and cancels with the buttons', async () => {
    const { onConfirm, onCancel } = setup()
    const u = userEvent.setup()

    await u.click(screen.getByRole('button', { name: 'Delete' }))
    await u.click(screen.getByRole('button', { name: 'Cancel' }))

    expect(onConfirm).toHaveBeenCalledTimes(1)
    expect(onCancel).toHaveBeenCalledTimes(1)
  })

  it('uses a custom confirm label', () => {
    setup({ confirmLabel: 'Remove' })

    expect(screen.getByRole('button', { name: 'Remove' })).toBeInTheDocument()
  })

  it('cancels with the Escape key', async () => {
    const { onCancel } = setup()

    await userEvent.setup().keyboard('{Escape}')

    expect(onCancel).toHaveBeenCalledTimes(1)
  })

  it('cancels when the dark background is clicked, but not when the dialog itself is clicked', () => {
    const { onCancel } = setup()
    const dialog = screen.getByRole('dialog')

    fireEvent.mouseDown(dialog)
    expect(onCancel).not.toHaveBeenCalled()

    fireEvent.mouseDown(dialog.parentElement)
    expect(onCancel).toHaveBeenCalledTimes(1)
  })

  it('shows an error inside the dialog', () => {
    setup({ error: 'Internal server error' })

    expect(screen.getByRole('alert')).toHaveTextContent('Internal server error')
  })

  it('while busy: disables both buttons and ignores Escape and the background', async () => {
    const { onCancel } = setup({ busy: true })

    expect(screen.getByRole('button', { name: 'Deleting...' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled()

    await userEvent.setup().keyboard('{Escape}')
    fireEvent.mouseDown(screen.getByRole('dialog').parentElement)

    expect(onCancel).not.toHaveBeenCalled()
  })
})
