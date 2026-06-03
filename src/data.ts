export interface RepoPreset {
  id: string;
  name: string;
  owner: string;
  description: string;
  language: string;
  stars: number;
  readme: string;
  structure: string;
  issues: string;
}

export const PRESET_REPOS: RepoPreset[] = [
  {
    id: "nanodom",
    name: "nanodom",
    owner: "oss-micro",
    description: "A secure, ultra-portable 1KB Virtual DOM rendering & element reconciliation library written in TypeScript.",
    language: "TypeScript",
    stars: 1240,
    readme: `# NanoDOM 🚀

A secure, ultra-portable 1KB Virtual DOM rendering & element reconciliation library. Designed for educational purposes and micro-frontend environments where bundle sizes represent a critical performance indicator.

## Core Features
- ⚡ **Lightweight**: Zero external dependencies, compiling down to exactly 1.2KB.
- 🔬 **Efficient Diffing**: Minimizes garbage collection through targeted node pool re-use.
- 🏗️ **JSX Primitives**: Drop-in compatible with standard JSX transpiler settings.
- 🔒 **Type-Safe**: Complete TypeScript interfaces for accurate autocomplete support.

## Getting Started

\`\`\`ts
import { h, render, patch } from 'nanodom';

const root = document.getElementById('app')!;
const vNode = h('div', { class: 'container' }, [
  h('h1', null, 'Hello NanoDOM'),
  h('p', null, 'Zero runtime overhead.')
]);

// Render the initial node
let activeDOM = render(root, vNode);
\`\`\`

## Architecture & Data Flow
1. User defines components using standard XML JSX, compiling to functional calls of 'h()'.
2. The 'h()' function generates Virtual Nodes: standard JSON objects describing tag, properties, and child arrays.
3. The 'render()' function mounts the virtual structure to a solid physical DOM container.
4. When property changes occur, the user triggers the 'patch()' reconciliation function which evaluates tree differences using an optimized double-ended pointer mismatch check.
`,
    structure: `- src/
  - index.ts (Entry-point exporting h, render, patch)
  - vnode.ts (Defining VNode interface schemas and jsx pruner helpers)
  - render.ts (Translating virtual elements to native client-side HTML objects)
  - diff.ts (Core reconcile logic holding comparative algorithm loops)
- tests/
  - render.test.ts (Testing tree injections)
  - diff.test.ts (Vesting node swapping, replacements, and deletion states)
- package.json (Standard build details)
- tsconfig.json (TypeScript properties)
`,
    issues: `Issue #21: Implement support for custom event listeners on functional nodes.
State: open
Labels: beginner-friendly, core-feature, help-wanted
Description: Currently, the render engine only supports standard HTML attributes (class, id, style). When adding an event listener such as "onClick" or "onInput", they are injected directly as literal string properties rather than attached via standard active addEventListener() callbacks. We need to parse property arrays starting with 'on', extract the event name, and bind the callbacks securely inside render.ts and patch.ts.

---

Issue #34: Avoid parent node reflickering by caching matched key attributes in children lists.
State: open
Labels: performance, advanced
Description: In our double-ended diffing algorithm in diff.ts, if children lists carry random sequence changes, they are completely re-rendered. Adding support for unique "key" properties as identifiers will allow us to rearrange items without discarding the target DOM wrapper element.
`
  },
  {
    id: "secureshield",
    name: "secureshield-express",
    owner: "guardian-net",
    description: "Highly performant security headers, JWT token decryptors, and sliding-window rate limiters in a single Express compiler package.",
    language: "NodeJS / Express",
    stars: 840,
    readme: `# SecureShield Express Middleware 👮

SecureShield is a plug-and-play security suite for modular Node.js microservices. Fast, composable middleware blocks designed to shield APIs from cross-site scripts, request bombardment, and unauthorized headers.

## Integrated Shields
- **X-Shield**: Auto-injections of CSP, HSTS, frame options, and XSS headers.
- **TokenGuard**: Fast, signature-caching JWT token authorization middleware.
- **FloodWall**: Dynamic rate limiter featuring standard memory as well as distributed Redis storage drivers.

## Middleware Example

\`\`\`ts
import express from 'express';
import { secureShield, tokenGuard, floodWall } from 'secureshield-express';

const app = express();

// Apply default headers globally
app.use(secureShield());

// Protect sensitive endpoints with TokenGuard & limits
app.post('/api/admin/deploy', floodWall({ max: 10 }), tokenGuard(), (req, res) => {
  res.json({ deployed: true });
});
\`\`\`
`,
    structure: `- src/
  - index.ts (Full module bundle exports)
  - headers/
    - xss-guard.ts (Dynamic injections of frame-headers and CSP tags)
  - auth/
    - token-guard.ts (JWT parsing, cache managers, and payload validators)
  - limiter/
    - flood-wall.ts (Express rate limit handlers)
    - storage.ts (Abstract store class supporting memory and Redis adapters)
- examples/
  - microservice.ts (Fully constructed running demo server)
- tsconfig.json
- package.json
`,
    issues: `Issue #43: Implement a memory sliding-window rate limit storage backend to prevent boundary bursts.
State: open
Labels: intermediate, security, coding
Description: Currently, the memory store in limiter/storage.ts uses a simple fixed-window threshold check (e.g., maximum 10 requests every minute). This leaves it vulnerable to "hour-boundary rushes" where a consumer sends 10 attacks at 12:59 and another 10 at 1:00, aggregating 20 hits in 2 seconds. We must implement a sliding window registry using timestamp arrays linked to consumer IP keys.

---

Issue #45: Fix incorrect standard error header status code for JWT token expiration details.
State: open
Labels: beginner-friendly, bug, express
Description: In auth/token-guard.ts, when checking the JWT validation outcomes, if the token is valid butExpired, the error is caught and routed as a 401 Unauthorized, returning a plain "Invalid credential state" error. According to standard security specs, we should return a clear response body and flag it separately with a refined HTTP 403 Forbidden or specific error header details so developers know to fetch a fresh accessToken.
`
  },
  {
    id: "taskspark",
    name: "taskspark",
    owner: "pixel-labs",
    description: "A local-first Kanban task board that functions entirely offline via IndexedDB, with fluid multi-view layouts.",
    language: "TypeScript / React",
    stars: 2150,
    readme: `# TaskSpark Offline Kanban Hub ⚡

TaskSpark is a reactive, client-side project dashboard designed to keep users working even during network dropouts. Powered by React, Tailwind CSS, and IndexedDB sync engines.

## Features
- **Offline Integrity**: Full IndexedDB persistence ensures no task list data is lost.
- **Board Grid Routing**: Kanban board columns, list aggregators, and calendar timelines.
- **Sync Adapters**: Background retry logic to sync drafts once connection is restored.
- **Ultra-Reactive UI**: Native CSS and motion hooks for visual card interactions.
`,
    structure: `- src/
  - main.tsx (DOM target registry)
  - App.tsx (Multi-pane container coordinating columns and tasks)
  - db/
    - local-store.ts (Dexie database schemas, task queries, metrics logger)
  - components/
    - BoardColumn.tsx (Interactive column holding custom status panels)
    - TaskCard.tsx (Individual card carrying descriptions and tags)
    - SyncBadge.tsx (Indicator representing server-connect sync flags)
  - hooks/
    - useLiveTasks.ts (Live indexedDB observer query wrapper)
- tailwind.config.js
- package.json
`,
    issues: `Issue #77: Incorporate drag-and-drop handles on the kanban visual rail.
State: open
Labels: beginner-friendly, ui-design, animations
Description: Let's make columns and cards movable! We need to add hoverable visual "grab grabbers" (6-dot drag icon) to BoardColumn.tsx. If the developer hovers on this grabber, the cursor should render as "grab", triggering the motion dragging boundaries correctly. Let's make sure it transitions naturally.

---

Issue #85: Prevent layout flickering and text input resets during indexedDB async operations.
State: open
Labels: intermediate, performance, react-hooks
Description: In App.tsx, the edit form triggers a dexie write, which immediately sets the task text in the DB. However, the useLiveTasks observer forces a full state redraw, causing the cursor focus to be lost mid-typing. We should store text draft changes in a local React state, and only dispatch indexedDB updates with debounce or when unfocused.
`
  }
];
