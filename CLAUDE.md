# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
# First-time setup
npm run setup          # install deps + prisma generate + migrate

# Development
npm run dev            # start dev server with Turbopack on localhost:3000
npm run dev:daemon     # same, backgrounded, logs to logs.txt

# Build & start
npm run build
npm run start

# Testing
npm run test           # run all Vitest tests
npx vitest run src/components/chat/__tests__/MessageList.test.tsx  # single test file

# Linting
npm run lint

# Database
npx prisma migrate dev  # apply new migrations
npm run db:reset        # drop and recreate DB from scratch
npx prisma generate     # regenerate client after schema changes
```

> The dev server requires `NODE_OPTIONS='--require ./node-compat.cjs'` (already included in npm scripts) — do not strip this when running Next.js commands directly.

## Architecture

UIGen is a Next.js 15 App Router app where Claude AI generates React components into a **virtual file system** (in-memory, never written to disk). The UI shows a chat panel, a Monaco code editor, and a live preview pane side-by-side.

### Request flow

1. User types a prompt in `ChatInterface` → POST to `/api/chat/route.ts`
2. The API reconstructs a `VirtualFileSystem` from the serialized `files` payload, then calls `streamText` (Vercel AI SDK) with Claude
3. Claude uses two tools: `str_replace_editor` (targeted edits) and `file_manager` (create/delete/list) — both operate on the in-memory `VirtualFileSystem`
4. The streaming response updates `FileSystemContext` on the client in real time
5. `PreviewFrame` runs the generated JSX through `jsx-transformer.ts` (Babel standalone) for live preview
6. On finish, the server persists updated messages + serialized file system to SQLite via Prisma (authenticated users only)

### Key files

| File | Purpose |
|---|---|
| `src/app/api/chat/route.ts` | Main AI endpoint; wires tools, streaming, and DB persistence |
| `src/lib/file-system.ts` | `VirtualFileSystem` class — in-memory tree with serialize/deserialize |
| `src/lib/provider.ts` | Returns real (`@ai-sdk/anthropic`) or mock language model based on `ANTHROPIC_API_KEY` |
| `src/lib/prompts/generation.tsx` | System prompt sent to Claude |
| `src/lib/tools/str-replace.ts` | Tool for targeted string-replacement edits to virtual files |
| `src/lib/tools/file-manager.ts` | Tool for file create/delete/list in virtual FS |
| `src/lib/transform/jsx-transformer.ts` | Runtime JSX → JS compilation for preview (Babel standalone) |
| `src/lib/contexts/file-system-context.tsx` | React context holding virtual FS state client-side |
| `src/lib/contexts/chat-context.tsx` | React context for chat message state |
| `src/middleware.ts` | Auth guard and project access routing |
| `src/actions/` | Server actions for project CRUD |
| `prisma/schema.prisma` | `User` + `Project` schema; `messages` and `data` stored as JSON strings |

### Auth model

- JWT sessions via `jose`, stored in cookies
- `bcrypt` for password hashing
- Anonymous users can generate components; only authenticated users get DB-persisted projects
- `anon-work-tracker.ts` tracks anonymous session state

### Mock provider

When `ANTHROPIC_API_KEY` is absent, `getLanguageModel()` in `provider.ts` returns a mock that produces static component code. `maxSteps` is capped at 4 (vs 40 for real Claude) to avoid repetition loops.

### Testing

Tests use Vitest + `@testing-library/react` with `jsdom`. Test files live in `__tests__/` folders adjacent to their components. The vitest config is in `vitest.config.mts`.
