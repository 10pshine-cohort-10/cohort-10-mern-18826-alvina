import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import RichTextEditor from "../../src/components/RichTextEditor";

describe("RichTextEditor (real Tiptap)", () => {
  it("shows the initial content in an accessible textbox", () => {
    render(
      <RichTextEditor
        value="<p>Hello <strong>world</strong></p>"
        onChange={() => {}}
      />,
    );

    const box = screen.getByRole("textbox", { name: "Note content" });
    expect(box).toHaveTextContent("Hello world");
    expect(box.querySelector("strong")).not.toBeNull();
  });

  it("starts empty when there is no value", () => {
    render(<RichTextEditor onChange={() => {}} />);

    expect(
      screen.getByRole("textbox", { name: "Note content" }),
    ).toHaveTextContent("");
  });

  it("has a toolbar with only the formatting the backend keeps", () => {
    render(<RichTextEditor value="" onChange={() => {}} />);

    const toolbar = screen.getByRole("toolbar", { name: "Formatting" });
    const names = Array.from(toolbar.querySelectorAll("button")).map((button) =>
      button.getAttribute("aria-label"),
    );
    expect(names).toEqual([
      "Bold",
      "Italic",
      "Underline",
      "Strikethrough",
      "Heading 1",
      "Heading 2",
      "Heading 3",
      "Bulleted list",
      "Numbered list",
      "Quote",
      "Inline code",
      "Code block",
      "Link",
    ]);
  });

  it("applies a heading from the toolbar and reports clean html", async () => {
    const onChange = jest.fn();
    render(<RichTextEditor value="<p>Hello</p>" onChange={onChange} />);

    await userEvent
      .setup()
      .click(screen.getByRole("button", { name: "Heading 1" }));

    await waitFor(() => expect(onChange).toHaveBeenCalled());
    expect(onChange.mock.calls.at(-1)[0]).toBe("<h1>Hello</h1>");
    expect(screen.getByRole("button", { name: "Heading 1" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  it("makes a bulleted list", async () => {
    const onChange = jest.fn();
    render(<RichTextEditor value="<p>item</p>" onChange={onChange} />);

    await userEvent
      .setup()
      .click(screen.getByRole("button", { name: "Bulleted list" }));

    await waitFor(() => expect(onChange).toHaveBeenCalled());
    expect(onChange.mock.calls.at(-1)[0]).toBe("<ul><li><p>item</p></li></ul>");
  });

  it("drops horizontal rules, which the backend would remove anyway", async () => {
    const onChange = jest.fn();
    render(<RichTextEditor value="<p>a</p><hr><p>b</p>" onChange={onChange} />);

    await userEvent
      .setup()
      .click(screen.getByRole("button", { name: "Heading 2" }));

    await waitFor(() => expect(onChange).toHaveBeenCalled());
    expect(onChange.mock.calls.at(-1)[0]).not.toContain("<hr");
  });

  it("reports an empty string when the editor is empty", async () => {
    const onChange = jest.fn();
    render(<RichTextEditor value="<p>x</p>" onChange={onChange} />);
    const u = userEvent.setup();

    await u.click(screen.getByRole("textbox", { name: "Note content" }));
    await u.keyboard("{Control>}a{/Control}{Backspace}");

    await waitFor(() => expect(onChange).toHaveBeenLastCalledWith(""));
  });

  describe("link form", () => {
    it("asks for an address, then asks to select text first", async () => {
      render(<RichTextEditor value="<p>Hello</p>" onChange={() => {}} />);
      const u = userEvent.setup();

      await u.click(screen.getByRole("button", { name: "Link" }));
      await u.click(screen.getByRole("button", { name: "Apply" }));
      expect(screen.getByRole("alert")).toHaveTextContent(
        "Enter a link address",
      );

      await u.type(screen.getByLabelText("Link address"), "example.com");
      await u.click(screen.getByRole("button", { name: "Apply" }));
      expect(screen.getByRole("alert")).toHaveTextContent(
        "Select some text first",
      );
    });

    it("refuses javascript: addresses", async () => {
      render(<RichTextEditor value="<p>Hello</p>" onChange={() => {}} />);
      const u = userEvent.setup();

      await u.click(screen.getByRole("button", { name: "Link" }));
      await u.type(
        screen.getByLabelText("Link address"),
        "javascript:alert(1)",
      );
      await u.click(screen.getByRole("button", { name: "Apply" }));

      expect(screen.getByRole("alert")).toHaveTextContent(
        "Only http, https and mailto links are allowed",
      );
    });

    it("can be closed", async () => {
      render(<RichTextEditor value="" onChange={() => {}} />);
      const u = userEvent.setup();

      await u.click(screen.getByRole("button", { name: "Link" }));
      expect(screen.getByLabelText("Link address")).toBeInTheDocument();
      await u.click(screen.getByRole("button", { name: "Close" }));

      expect(screen.queryByLabelText("Link address")).not.toBeInTheDocument();
    });
  });
});
