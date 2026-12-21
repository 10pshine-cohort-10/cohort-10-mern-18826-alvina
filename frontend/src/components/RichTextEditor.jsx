import { useEffect, useState } from "react";
import { EditorContent, useEditor, useEditorState } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import "./noteContent.css";

const buttonBase =
  "rounded-md border px-2.5 py-1 text-sm transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#355941]";
const buttonOn = "border-[#2f5139] bg-[#2f5139] text-white";
const buttonOff = "border-[#ccd1cc] bg-white text-[#334136] hover:bg-[#f1f3f1]";

// Sirf wahi formatting jo backend (sanitize-html) save hone deta hai
const TOOLS = [
  {
    id: "bold",
    label: "Bold",
    text: "B",
    style: "font-bold",
    run: (chain) => chain.toggleBold(),
  },
  {
    id: "italic",
    label: "Italic",
    text: "I",
    style: "italic",
    run: (chain) => chain.toggleItalic(),
  },
  {
    id: "underline",
    label: "Underline",
    text: "U",
    style: "underline",
    run: (chain) => chain.toggleUnderline(),
  },
  {
    id: "strike",
    label: "Strikethrough",
    text: "S",
    style: "line-through",
    run: (chain) => chain.toggleStrike(),
  },
  {
    id: "h1",
    label: "Heading 1",
    text: "H1",
    run: (chain) => chain.toggleHeading({ level: 1 }),
  },
  {
    id: "h2",
    label: "Heading 2",
    text: "H2",
    run: (chain) => chain.toggleHeading({ level: 2 }),
  },
  {
    id: "h3",
    label: "Heading 3",
    text: "H3",
    run: (chain) => chain.toggleHeading({ level: 3 }),
  },
  {
    id: "bulletList",
    label: "Bulleted list",
    text: "Bullets",
    run: (chain) => chain.toggleBulletList(),
  },
  {
    id: "orderedList",
    label: "Numbered list",
    text: "Numbers",
    run: (chain) => chain.toggleOrderedList(),
  },
  {
    id: "blockquote",
    label: "Quote",
    text: "Quote",
    run: (chain) => chain.toggleBlockquote(),
  },
  {
    id: "code",
    label: "Inline code",
    text: "Code",
    run: (chain) => chain.toggleCode(),
  },
  {
    id: "codeBlock",
    label: "Code block",
    text: "Block",
    run: (chain) => chain.toggleCodeBlock(),
  },
];

const getActiveState = (editor) => ({
  bold: editor.isActive("bold"),
  italic: editor.isActive("italic"),
  underline: editor.isActive("underline"),
  strike: editor.isActive("strike"),
  h1: editor.isActive("heading", { level: 1 }),
  h2: editor.isActive("heading", { level: 2 }),
  h3: editor.isActive("heading", { level: 3 }),
  bulletList: editor.isActive("bulletList"),
  orderedList: editor.isActive("orderedList"),
  blockquote: editor.isActive("blockquote"),
  code: editor.isActive("code"),
  codeBlock: editor.isActive("codeBlock"),
  link: editor.isActive("link"),
});

// Backend sirf http, https aur mailto links rakhta hai
const SAFE_LINK = /^(https?:\/\/|mailto:)/i;
const HAS_SCHEME = /^[a-z][a-z0-9+.-]*:/i;

export default function RichTextEditor({ value, onChange, disabled = false }) {
  const [linkOpen, setLinkOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState("");
  const [linkError, setLinkError] = useState("");

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
        horizontalRule: false, // backend <hr> hata deta hai
        trailingNode: false,
        link: { openOnClick: false, autolink: false, defaultProtocol: "https" },
      }),
    ],
    content: value || "",
    editorProps: {
      attributes: {
        class:
          "note-content min-h-[180px] px-3 py-2 text-sm focus:outline-none",
        role: "textbox",
        "aria-multiline": "true",
        "aria-label": "Note content",
      },
    },
    onUpdate: ({ editor: current }) =>
      onChange(current.isEmpty ? "" : current.getHTML()),
  });

  const active = useEditorState({
    editor,
    selector: ({ editor: current }) =>
      current ? getActiveState(current) : null,
  });

  useEffect(() => {
    if (editor) editor.setEditable(!disabled);
  }, [editor, disabled]);

  if (!editor || !active) return null;

  const openLinkForm = () => {
    setLinkUrl(editor.getAttributes("link").href || "");
    setLinkError("");
    setLinkOpen(true);
  };

  const applyLink = () => {
    const raw = linkUrl.trim();
    if (!raw) {
      setLinkError("Enter a link address");
      return;
    }
    const href = HAS_SCHEME.test(raw) ? raw : `https://${raw}`;
    if (!SAFE_LINK.test(href)) {
      setLinkError("Only http, https and mailto links are allowed");
      return;
    }
    if (editor.state.selection.empty && !editor.isActive("link")) {
      setLinkError("Select some text first, then add the link");
      return;
    }
    editor.chain().focus().extendMarkRange("link").setLink({ href }).run();
    setLinkOpen(false);
  };

  const removeLink = () => {
    editor.chain().focus().extendMarkRange("link").unsetLink().run();
    setLinkOpen(false);
  };

  return (
    <div className="rounded-md border border-[#cbd0cb] bg-white focus-within:border-[#355941] focus-within:ring-1 focus-within:ring-[#355941]">
      <div
        role="toolbar"
        aria-label="Formatting"
        className="flex flex-wrap gap-1.5 border-b border-[#e3e6e3] p-2"
      >
        {TOOLS.map((tool) => (
          <button
            key={tool.id}
            type="button"
            aria-label={tool.label}
            aria-pressed={active[tool.id]}
            title={tool.label}
            disabled={disabled}
            // mouse-down par editor ki selection na jaye
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => tool.run(editor.chain().focus()).run()}
            className={`${buttonBase} ${tool.style || "font-medium"} ${active[tool.id] ? buttonOn : buttonOff}`}
          >
            {tool.text}
          </button>
        ))}
        <button
          type="button"
          aria-label="Link"
          aria-pressed={active.link}
          title="Link"
          disabled={disabled}
          onMouseDown={(event) => event.preventDefault()}
          onClick={openLinkForm}
          className={`${buttonBase} font-medium ${active.link ? buttonOn : buttonOff}`}
        >
          Link
        </button>
      </div>

      {linkOpen && (
        <div className="flex flex-wrap items-end gap-2 border-b border-[#e3e6e3] bg-[#f7f8f7] p-2">
          <div className="min-w-[200px] flex-1">
            <label
              htmlFor="link-url"
              className="mb-1 block text-xs font-medium text-[#3f463f]"
            >
              Link address
            </label>
            <input
              id="link-url"
              type="text"
              disabled={disabled}
              value={linkUrl}
              onChange={(event) => setLinkUrl(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  applyLink();
                }
              }}
              placeholder="https://example.com"
              className="w-full rounded-md border border-[#cbd0cb] bg-white px-2 py-1.5 text-sm focus:border-[#355941] focus:outline-none focus:ring-1 focus:ring-[#355941]"
            />
          </div>
          <button
            type="button"
            onClick={applyLink}
            disabled={disabled}
            className={`${buttonBase} ${buttonOn}`}
          >
            Apply
          </button>
          {active.link && (
            <button
              type="button"
              onClick={removeLink}
              disabled={disabled}
              className={`${buttonBase} ${buttonOff}`}
            >
              Remove link
            </button>
          )}
          <button
            type="button"
            onClick={() => setLinkOpen(false)}
            disabled={disabled}
            className={`${buttonBase} ${buttonOff}`}
          >
            Close
          </button>
          {linkError && (
            <p role="alert" className="basis-full text-xs text-red-700">
              {linkError}
            </p>
          )}
        </div>
      )}

      <EditorContent editor={editor} />
    </div>
  );
}
