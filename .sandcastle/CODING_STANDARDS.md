# Coding Standards

## Language & Tone

- All user-facing text must be in the language defined in the project brief
- No emojis anywhere — not in UI text, not in comments, not in commit messages
- Clear, concrete language — no marketing buzzwords

## CSS

- **CSS Custom Properties only** — no Tailwind, no CSS Modules, no styled-components, no inline `style` props
- All color and typography values must reference tokens defined in `src/styles/tokens.css` — no hardcoded hex values, no hardcoded font sizes
- Component styles belong in `src/styles/site.css`
- Class names use kebab-case

## TypeScript

- Strict mode is enabled — no `any`, no non-null assertions (`!`) without a comment explaining why it is safe
- All component props must be explicitly typed
- Use `type` for object shapes, not `interface`
- Default exports for React components, named exports for utilities and types

## React & Next.js

- Add `'use client'` only when a component uses browser APIs, event handlers, or React hooks — server components by default
- No `useEffect` for logic that can be handled server-side or via CSS
- Static export is required (`output: 'export'` in `next.config.ts`) — no server-only Next.js features

## Verification

Before committing, always run:

```
npm run typecheck
npm run build
```

Both must pass with zero errors.

## Comments

Write no comments by default. Add one only when the **why** is non-obvious: a hidden constraint, a workaround for a specific bug, a subtle invariant. Never describe what the code does.
