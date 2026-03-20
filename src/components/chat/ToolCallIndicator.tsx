"use client";

import { Loader2 } from "lucide-react";

interface ToolCallIndicatorProps {
  toolName: string;
  args: Record<string, unknown>;
  state: "call" | "partial-call" | "result";
}

function getFileName(path: unknown): string {
  if (typeof path !== "string" || !path) return "";
  return path.split("/").pop() ?? path;
}

function getLabel(toolName: string, args: Record<string, unknown>): string {
  if (toolName === "str_replace_editor") {
    const command = args.command as string | undefined;
    const fileName = getFileName(args.path);
    switch (command) {
      case "create":
        return fileName ? `Creating ${fileName}` : "Creating file";
      case "str_replace":
      case "insert":
        return fileName ? `Editing ${fileName}` : "Editing file";
      case "view":
        return fileName ? `Reading ${fileName}` : "Reading file";
      default:
        return fileName ? `Editing ${fileName}` : "Editing file";
    }
  }

  if (toolName === "file_manager") {
    const command = args.command as string | undefined;
    const fileName = getFileName(args.path);
    switch (command) {
      case "delete":
        return fileName ? `Deleting ${fileName}` : "Deleting file";
      case "rename": {
        const newFileName = getFileName(args.new_path);
        return fileName && newFileName
          ? `Renaming ${fileName} to ${newFileName}`
          : "Renaming file";
      }
      default:
        return fileName ? `Updating ${fileName}` : "Updating file";
    }
  }

  return toolName;
}

export function ToolCallIndicator({ toolName, args, state }: ToolCallIndicatorProps) {
  const label = getLabel(toolName, args);
  const isDone = state === "result";

  return (
    <div className="inline-flex items-center gap-2 mt-2 px-3 py-1.5 bg-neutral-50 rounded-lg text-xs font-mono border border-neutral-200">
      {isDone ? (
        <div className="w-2 h-2 rounded-full bg-emerald-500" />
      ) : (
        <Loader2 className="w-3 h-3 animate-spin text-blue-600" />
      )}
      <span className="text-neutral-700">{label}</span>
    </div>
  );
}
