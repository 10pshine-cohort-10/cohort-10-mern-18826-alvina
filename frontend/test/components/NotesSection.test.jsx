import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import NotesSection from "../../src/components/NotesSection";
import { json, makeNote, mockBackend } from "../helpers";

// Asli editor ki jagah saada textarea: yahan list, form aur delete ke flows test ho rahe hain
jest.mock("../../src/components/RichTextEditor", () =>
  require("../helpers").editorMock(),
);

const EMPTY = "No notes yet. Create your first note.";

// Notes screen render karo aur pehli list aane tak ruko
const open = async (options, readyText = "Note 1") => {
  const state = mockBackend(options);
  const u = userEvent.setup();
  render(<NotesSection />);
  await screen.findByText(readyText);
  return { state, u };
};

const click = (u, name) => u.click(screen.getByRole("button", { name }));

describe("NotesSection", () => {
  beforeEach(() => {
    jest.spyOn(console, "error").mockImplementation(() => {});
  });

  describe("loading the list", () => {
    it("shows the notes with a short preview and the update time", async () => {
      await open({ notes: [makeNote(1), makeNote(2)] });

      expect(screen.getByText("Note 2")).toBeInTheDocument();
      expect(screen.getByText("Body of note 1")).toBeInTheDocument();
      expect(screen.getAllByText(/^Updated /)).toHaveLength(2);
    });

    it('shows "Loading notes..." while the list is being fetched', async () => {
      let finish;
      const state = mockBackend();
      const original = fetch.getMockImplementation();
      fetch.mockImplementation(
        (url, options) =>
          new Promise((resolve) => {
            finish = () => resolve(original(url, options));
          }),
      );
      render(<NotesSection />);

      expect(screen.getByRole("status")).toHaveTextContent("Loading notes...");
      finish();
      expect(await screen.findByText(EMPTY)).toBeInTheDocument();
      expect(state.calls).toHaveLength(1);
    });

    it("shows an empty state when there are no notes", async () => {
      await open(undefined, EMPTY);

      expect(screen.getByText(EMPTY)).toBeInTheDocument();
    });

    it('shows an error with "Try again" when loading fails, and recovers', async () => {
      let failing = true;
      mockBackend({
        notes: [makeNote(1)],
        overrides: {
          "GET /notes": (state) =>
            failing
              ? json(500, { message: "Internal server error" })
              : json(200, { notes: state.notes }),
        },
      });
      render(<NotesSection />);

      expect(await screen.findByRole("alert")).toHaveTextContent(
        "Internal server error",
      );

      failing = false;
      await click(userEvent.setup(), "Try again");

      expect(await screen.findByText("Note 1")).toBeInTheDocument();
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    });

    it("shows an error instead of breaking when the server sends a strange reply", async () => {
      mockBackend({
        overrides: { "GET /notes": () => json(200, { data: "oops" }) },
      });
      render(<NotesSection />);

      expect(await screen.findByRole("alert")).toHaveTextContent(
        "Unexpected response from the server",
      );
      expect(
        screen.getByRole("button", { name: "Try again" }),
      ).toBeInTheDocument();
    });

    it("loads more notes page by page", async () => {
      const notes = Array.from({ length: 25 }, (_, index) =>
        makeNote(index + 1),
      );
      const { state, u } = await open({ notes });

      expect(screen.getAllByRole("article")).toHaveLength(20);
      await click(u, "Load more");

      await waitFor(() =>
        expect(screen.getAllByRole("article")).toHaveLength(25),
      );
      expect(
        state.calls.some((call) => call.path === "/notes?limit=20&offset=20"),
      ).toBe(true);
      expect(
        screen.queryByRole("button", { name: "Load more" }),
      ).not.toBeInTheDocument();
    });

    it("shows an error and keeps the list when loading more fails", async () => {
      const notes = Array.from({ length: 20 }, (_, index) =>
        makeNote(index + 1),
      );
      const { u } = await open({
        notes,
        overrides: {
          "GET /notes": (state, { path }) =>
            path.includes("offset=20")
              ? json(500, { message: "Internal server error" })
              : json(200, { notes: state.notes }),
        },
      });

      await click(u, "Load more");

      expect(await screen.findByRole("alert")).toHaveTextContent(
        "Internal server error",
      );
      expect(screen.getAllByRole("article")).toHaveLength(20);
    });

    it('does not show "Load more" when everything fits on one page', async () => {
      await open({ notes: [makeNote(1)] });

      expect(
        screen.queryByRole("button", { name: "Load more" }),
      ).not.toBeInTheDocument();
    });
  });

  describe("creating a note", () => {
    it("creates a note (title is trimmed) and shows it at the top", async () => {
      const { state, u } = await open({ notes: [makeNote(1)] });

      await click(u, "New note");
      await u.type(screen.getByLabelText("Title"), "  Shopping list  ");
      await u.type(
        screen.getByRole("textbox", { name: "Note content" }),
        "Milk and eggs",
      );
      await click(u, "Save note");

      expect(await screen.findByText("Shopping list")).toBeInTheDocument();
      expect(state.calls.find((call) => call.method === "POST")).toMatchObject({
        path: "/notes",
        body: { title: "Shopping list", content: "Milk and eggs" },
      });
      expect(
        screen.queryByRole("form", { name: "New note" }),
      ).not.toBeInTheDocument();
      expect(screen.getAllByRole("heading", { level: 3 })[0]).toHaveTextContent(
        "Shopping list",
      );
    });

    it("does not call the server when the title is empty", async () => {
      const { state, u } = await open(undefined, EMPTY);

      await click(u, "New note");
      await u.type(screen.getByLabelText("Title"), "   ");
      await click(u, "Save note");

      expect(await screen.findByRole("alert")).toHaveTextContent(
        "Title is required",
      );
      expect(state.calls.some((call) => call.method === "POST")).toBe(false);
    });

    it("rejects a title longer than 200 characters", async () => {
      const { state, u } = await open(undefined, EMPTY);

      await click(u, "New note");
      await u.click(screen.getByLabelText("Title"));
      await u.paste("a".repeat(201));
      await click(u, "Save note");

      expect(await screen.findByRole("alert")).toHaveTextContent(
        "Title must be at most 200 characters",
      );
      expect(state.calls.some((call) => call.method === "POST")).toBe(false);
    });

    it("keeps the form open with the typed text when the server rejects the note", async () => {
      const { u } = await open(
        {
          overrides: {
            "POST /notes": () =>
              json(400, {
                message: "Validation failed",
                errors: ["title is required"],
              }),
          },
        },
        EMPTY,
      );

      await click(u, "New note");
      await u.type(screen.getByLabelText("Title"), "Draft");
      await click(u, "Save note");

      expect(await screen.findByRole("alert")).toHaveTextContent(
        "title is required",
      );
      expect(screen.getByLabelText("Title")).toHaveValue("Draft");
      expect(screen.getByRole("button", { name: "Save note" })).toBeEnabled();
    });

    it("closes the form with Cancel without saving", async () => {
      const { state, u } = await open(undefined, EMPTY);

      await click(u, "New note");
      await click(u, "Cancel");

      expect(screen.queryByLabelText("Title")).not.toBeInTheDocument();
      expect(state.calls.some((call) => call.method === "POST")).toBe(false);
    });
  });

  describe("editing a note", () => {
    it("fills the form with the note, saves, and moves the note to the top", async () => {
      const { state, u } = await open({
        notes: [makeNote(1), makeNote(2), makeNote(3)],
      });

      await click(u, "Edit Note 3");
      const titleInput = screen.getByLabelText("Title");
      expect(titleInput).toHaveValue("Note 3");
      expect(screen.getByRole("textbox", { name: "Note content" })).toHaveValue(
        "<p>Body of note 3</p>",
      );

      await u.clear(titleInput);
      await u.type(titleInput, "Renamed");
      await click(u, "Save note");

      expect(await screen.findByText("Renamed")).toBeInTheDocument();
      expect(state.calls.find((call) => call.method === "PUT")).toMatchObject({
        path: "/notes/3",
        body: { title: "Renamed" },
      });
      expect(screen.queryByText("Note 3")).not.toBeInTheDocument();
      expect(screen.getAllByRole("heading", { level: 3 })[0]).toHaveTextContent(
        "Renamed",
      );
    });

    it("cancelling an edit keeps the note unchanged", async () => {
      const { state, u } = await open({ notes: [makeNote(1)] });

      await click(u, "Edit Note 1");
      await u.type(screen.getByLabelText("Title"), " changed");
      await click(u, "Cancel");

      expect(await screen.findByText("Note 1")).toBeInTheDocument();
      expect(state.calls.some((call) => call.method === "PUT")).toBe(false);
    });

    it("shows the server message when the note no longer exists", async () => {
      const { u } = await open({
        notes: [makeNote(1)],
        overrides: {
          "PUT /notes/1": () => json(404, { message: "Note not found" }),
        },
      });

      await click(u, "Edit Note 1");
      await click(u, "Save note");

      expect(await screen.findByRole("alert")).toHaveTextContent(
        "Note not found",
      );
    });
  });

  describe("deleting a note", () => {
    const openDelete = async (options) => {
      const { state, u } = await open(options);
      await click(u, "Delete Note 1");
      return { state, u, dialog: screen.getByRole("dialog") };
    };
    const confirm = (u, dialog) =>
      u.click(within(dialog).getByRole("button", { name: "Delete" }));

    it("asks for confirmation, and Cancel keeps the note", async () => {
      const { state, u, dialog } = await openDelete({ notes: [makeNote(1)] });
      expect(dialog).toHaveTextContent("Delete this note?");
      expect(
        within(dialog).getByRole("button", { name: "Cancel" }),
      ).toHaveFocus();

      await u.click(within(dialog).getByRole("button", { name: "Cancel" }));

      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      expect(screen.getByText("Note 1")).toBeInTheDocument();
      expect(state.calls.some((call) => call.method === "DELETE")).toBe(false);
    });

    it("the Escape key closes the confirmation", async () => {
      const { u } = await openDelete({ notes: [makeNote(1)] });
      await u.keyboard("{Escape}");

      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    it("deletes the note after confirming", async () => {
      const { state, u, dialog } = await openDelete({
        notes: [makeNote(1), makeNote(2)],
      });
      await confirm(u, dialog);

      expect(await screen.findByText("Note 2")).toBeInTheDocument();
      await waitFor(() =>
        expect(screen.queryByText("Note 1")).not.toBeInTheDocument(),
      );
      expect(state.calls.find((call) => call.method === "DELETE").path).toBe(
        "/notes/1",
      );
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    it("keeps the note and shows the error when deleting fails", async () => {
      const { u, dialog } = await openDelete({
        notes: [makeNote(1)],
        overrides: {
          "DELETE /notes/1": () =>
            json(500, { message: "Internal server error" }),
        },
      });
      await confirm(u, dialog);

      expect(await within(dialog).findByRole("alert")).toHaveTextContent(
        "Internal server error",
      );
      expect(screen.getByText("Note 1")).toBeInTheDocument();
    });

    it("treats a 404 on delete as already deleted", async () => {
      const { u, dialog } = await openDelete({
        notes: [makeNote(1)],
        overrides: {
          "DELETE /notes/1": (state) => {
            state.notes = [];
            return json(404, { message: "Note not found" });
          },
        },
      });
      await confirm(u, dialog);

      expect(await screen.findByText(EMPTY)).toBeInTheDocument();
    });
  });

  describe("showing a note safely", () => {
    it("removes scripts, event handlers and javascript: links from the full note", async () => {
      const dirty =
        "<p>Hi <strong>there</strong></p><script>window.hacked = 1</script>" +
        '<img src="x" onerror="window.hacked = 2"><a href="javascript:window.hacked = 3">bad</a>' +
        '<a href="https://ok.example">ok</a><ul><li>item</li></ul>';
      const { u } = await open({ notes: [makeNote(1, { content: dirty })] });

      await click(u, "Show full note");

      const article = screen.getByRole("article");
      expect(article.querySelector("script")).toBeNull();
      expect(article.querySelector("img")).toBeNull();
      expect(article.querySelector("[onerror]")).toBeNull();
      expect(window.hacked).toBeUndefined();
      expect(screen.getByText("bad").closest("a")).not.toHaveAttribute("href");
      const ok = screen.getByText("ok").closest("a");
      expect(ok).toHaveAttribute("href", "https://ok.example");
      expect(ok).toHaveAttribute("rel", "noopener noreferrer");
      expect(ok).toHaveAttribute("target", "_blank");
      expect(screen.getByText("item").tagName).toBe("LI");

      await click(u, "Show less");
      expect(article.querySelector("ul")).toBeNull();
    });

    it('offers "Show full note" for long text and for formatted notes only', async () => {
      await open({
        notes: [
          makeNote(1, { content: "<p>short</p>" }),
          makeNote(2, { content: `<p>${"long ".repeat(60)}</p>` }),
          makeNote(3, { content: "<h1>Heading</h1>" }),
        ],
      });

      const buttonsIn = (title) =>
        within(screen.getByRole("article", { name: title })).queryAllByRole(
          "button",
          { name: "Show full note" },
        );
      expect(buttonsIn("Note 1")).toHaveLength(0);
      expect(buttonsIn("Note 2")).toHaveLength(1);
      expect(buttonsIn("Note 3")).toHaveLength(1);
    });

    it('shortens a long preview with "..."', async () => {
      await open({
        notes: [makeNote(1, { content: `<p>${"x".repeat(300)}</p>` })],
      });

      expect(screen.getByText(`${"x".repeat(140)}...`)).toBeInTheDocument();
    });
  });
});
