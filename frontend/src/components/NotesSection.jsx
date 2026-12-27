import { useEffect, useRef, useState } from "react";
import Button from "./Button";
import ConfirmDialog from "./ConfirmDialog";
import FormError from "./FormError";
import NoteCard from "./NoteCard";
import NoteForm from "./NoteForm";
import AccessibleModal from "./AccessibleModal";
import { useNotes } from "../hooks/useNotes";

export default function NotesSection() {
  const {
    notes,
    status,
    error,
    hasMore,
    loadingMore,
    moreError,
    searchQuery,
    setSearchQuery,
    retry,
    loadMore,
    addNote,
    editNote,
    removeNote,
  } = useNotes();

  const [editing, setEditing] = useState(null); // null | 'new' | edit hone wala note
  const [noteToDelete, setNoteToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [editorSaving, setEditorSaving] = useState(false);
  const editorTitleRef = useRef(null);
  const newNoteRef = useRef(null);
  // Note ki copy state mein hai, taake search ka naya jawab draft band na kare
  const editingNote = editing && editing !== "new" ? editing : null;

  useEffect(() => {
    const handleStorage = (event) => {
      if (event.key !== "token" && event.key !== null) return;
      setEditing(null);
      setEditorSaving(false);
      setNoteToDelete(null);
    };
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  const closeDialog = () => {
    setNoteToDelete(null);
    setDeleteError("");
  };

  const confirmDelete = async () => {
    setDeleting(true);
    setDeleteError("");
    try {
      await removeNote(noteToDelete.id);
      if (editing?.id === noteToDelete.id) setEditing(null);
      closeDialog();
    } catch (err) {
      setDeleteError(err.message);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <section aria-label="Notes">
      <div className="mb-7 flex items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-[#74806f]">My notebook</p>
          <h1 className="font-display mt-1 text-3xl font-bold">My notes</h1>
        </div>
        <Button ref={newNoteRef} type="button" onClick={() => setEditing("new")}>
          <span aria-hidden="true" className="mr-1.5">
            +
          </span>{" "}
          New note
        </Button>
      </div>

      <div className="mb-6">
        <label htmlFor="notes-search" className="sr-only">
          Search notes
        </label>
        <div className="relative max-w-xl">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#7a807a]"
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <circle cx="11" cy="11" r="7"></circle>
              <path d="m20 20-3.5-3.5"></path>
            </svg>
          </span>
          <input
            id="notes-search"
            type="search"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="Search notes by title or content..."
            className="w-full rounded-full border border-[#d6dcd5] bg-white py-3 pl-11 pr-11 text-sm shadow-sm outline-none transition focus:border-[#7e997f] focus:ring-2 focus:ring-[#b9cbb5]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full text-[#7a807a] hover:bg-[#edf1ea]"
            >
              x
            </button>
          )}
        </div>
      </div>

      {status === "loading" && (
        <p role="status" className="mt-4 text-sm text-[#6b726b]">
          Loading notes...
        </p>
      )}

      {status === "error" && (
        <div className="mt-4">
          <FormError errors={[error]} />
          <Button
            type="button"
            variant="secondary"
            className="mt-3"
            onClick={retry}
          >
            Try again
          </Button>
        </div>
      )}

      {status === "ready" && notes.length === 0 && searchQuery.trim() && (
        <p className="mt-4 rounded-lg border border-[#dfe4dc] bg-white px-5 py-8 text-center text-sm text-[#6b726b]">
          No notes match "{searchQuery.trim()}".
        </p>
      )}

      {status === "ready" &&
        notes.length === 0 &&
        !searchQuery.trim() &&
        editing !== "new" && (
          <p className="mt-4 text-sm text-[#6b726b]">
            No notes yet. Create your first note.
          </p>
        )}

      {status === "ready" && notes.length > 0 && (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {notes.map((note) => (
            <NoteCard
              key={note.id}
              note={note}
              onEdit={(item) => setEditing(item)}
              onDelete={setNoteToDelete}
            />
          ))}
        </div>
      )}

      {status === "ready" && hasMore && (
        <div className="mt-4">
          <FormError errors={moreError ? [moreError] : []} />
          <Button
            type="button"
            variant="secondary"
            onClick={loadMore}
            disabled={loadingMore}
          >
            {loadingMore ? "Loading..." : "Load more"}
          </Button>
        </div>
      )}

      {noteToDelete && (
        <ConfirmDialog
          title="Delete this note?"
          message={`"${noteToDelete.title}" will be deleted permanently.`}
          busy={deleting}
          error={deleteError}
          onConfirm={confirmDelete}
          onCancel={closeDialog}
        />
      )}

      {(editing === "new" || editingNote) && (
        <AccessibleModal
          labelledBy="note-editor-title"
          initialFocusRef={editorTitleRef}
          fallbackFocusRef={newNoteRef}
          busy={editorSaving}
          onClose={() => {
            if (!editorSaving) setEditing(null);
          }}
          backdropClassName="bg-[#26332c]/45 backdrop-blur-sm"
          panelClassName="w-full max-w-2xl rounded-2xl border border-[#d6d8ca] bg-[#fffdf4] p-2 shadow-[0_24px_70px_rgba(38,51,44,0.28)]"
        >
          <span id="note-editor-title" className="sr-only">
            {editing === "new" ? "New note" : "Edit note"}
          </span>
          <NoteForm
            note={editingNote || undefined}
            titleRef={editorTitleRef}
            onSavingChange={setEditorSaving}
            onSubmit={async (data) => {
              const submittingEditing = editing;
              if (submittingEditing === "new") await addNote(data);
              else await editNote(editingNote.id, data);
              setEditing((current) =>
                current === submittingEditing ? null : current,
              );
            }}
            onCancel={() => setEditing(null)}
          />
        </AccessibleModal>
      )}
    </section>
  );
}
