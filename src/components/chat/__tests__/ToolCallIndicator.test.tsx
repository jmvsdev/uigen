import { test, expect, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";

afterEach(() => {
  cleanup();
});
import { ToolCallIndicator } from "../ToolCallIndicator";

test("shows 'Creating <filename>' for str_replace_editor create command", () => {
  render(
    <ToolCallIndicator
      toolName="str_replace_editor"
      args={{ command: "create", path: "src/components/Button.tsx" }}
      state="result"
    />
  );
  expect(screen.getByText("Creating Button.tsx")).toBeDefined();
});

test("shows 'Editing <filename>' for str_replace_editor str_replace command", () => {
  render(
    <ToolCallIndicator
      toolName="str_replace_editor"
      args={{ command: "str_replace", path: "src/components/Card.tsx" }}
      state="result"
    />
  );
  expect(screen.getByText("Editing Card.tsx")).toBeDefined();
});

test("shows 'Editing <filename>' for str_replace_editor insert command", () => {
  render(
    <ToolCallIndicator
      toolName="str_replace_editor"
      args={{ command: "insert", path: "src/components/Card.tsx" }}
      state="result"
    />
  );
  expect(screen.getByText("Editing Card.tsx")).toBeDefined();
});

test("shows 'Reading <filename>' for str_replace_editor view command", () => {
  render(
    <ToolCallIndicator
      toolName="str_replace_editor"
      args={{ command: "view", path: "src/App.tsx" }}
      state="result"
    />
  );
  expect(screen.getByText("Reading App.tsx")).toBeDefined();
});

test("shows 'Deleting <filename>' for file_manager delete command", () => {
  render(
    <ToolCallIndicator
      toolName="file_manager"
      args={{ command: "delete", path: "src/components/OldComponent.tsx" }}
      state="result"
    />
  );
  expect(screen.getByText("Deleting OldComponent.tsx")).toBeDefined();
});

test("shows 'Renaming <file> to <newfile>' for file_manager rename command", () => {
  render(
    <ToolCallIndicator
      toolName="file_manager"
      args={{ command: "rename", path: "src/Foo.tsx", new_path: "src/Bar.tsx" }}
      state="result"
    />
  );
  expect(screen.getByText("Renaming Foo.tsx to Bar.tsx")).toBeDefined();
});

test("falls back to tool name for unknown tools", () => {
  render(
    <ToolCallIndicator
      toolName="some_unknown_tool"
      args={{}}
      state="result"
    />
  );
  expect(screen.getByText("some_unknown_tool")).toBeDefined();
});

test("shows green dot when state is result", () => {
  const { container } = render(
    <ToolCallIndicator
      toolName="str_replace_editor"
      args={{ command: "create", path: "Button.tsx" }}
      state="result"
    />
  );
  expect(container.querySelector(".bg-emerald-500")).toBeDefined();
});

test("shows spinner when state is call (in progress)", () => {
  const { container } = render(
    <ToolCallIndicator
      toolName="str_replace_editor"
      args={{ command: "create", path: "Button.tsx" }}
      state="call"
    />
  );
  expect(container.querySelector(".animate-spin")).toBeDefined();
  expect(container.querySelector(".bg-emerald-500")).toBeNull();
});

test("shows spinner when state is partial-call", () => {
  const { container } = render(
    <ToolCallIndicator
      toolName="str_replace_editor"
      args={{ command: "str_replace", path: "App.tsx" }}
      state="partial-call"
    />
  );
  expect(container.querySelector(".animate-spin")).toBeDefined();
});

test("handles missing path gracefully", () => {
  render(
    <ToolCallIndicator
      toolName="str_replace_editor"
      args={{ command: "create" }}
      state="result"
    />
  );
  expect(screen.getByText("Creating file")).toBeDefined();
});
