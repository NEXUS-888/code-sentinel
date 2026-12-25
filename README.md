# Code Sentinel

**Browser-based code similarity, plagiarism detection, and Git commit telemetry analysis for hackathons and academic reviews.**

![React](https://img.shields.io/badge/React-18-61dafb?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178c6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-5.4-646cff?logo=vite&logoColor=white)
![Tests](https://img.shields.io/badge/tests-Vitest-6e9f18?logo=vitest&logoColor=white)

Code Sentinel lets reviewers upload repositories or ZIP archives, normalize source code across languages, compute Winnowed k-gram fingerprints, filter common boilerplate hashes, inspect side-by-side matching segments, and flag suspicious single-commit dumps via Git telemetry.

## Core capabilities

- **Real-world Winnowing engine** ([`src/services/analysisEngine.ts`](src/services/analysisEngine.ts)):
  - `normalizeCode` — strips language-family comments, normalizes literals, and maps identifiers to generic tokens while keeping structural keywords intact.
  - `computeWinnowedFingerprints` — generates robust k-gram fingerprints invariant to variable renaming and whitespace edits.
  - `filterBoilerplateHashes` — suppresses common framework/starter-template noise (with static boilerplate fallback for small corpora where `N < 5`).
  - `computeSimilarityScores` & `findMatchingSegments` — quantifies pairwise overlap and highlights exact matching blocks.
  - `parseGitTelemetry` — surfaces anomalous commit patterns such as massive single-commit dumps vs. incremental development.
- **Dashboard & Project Explorer** (`src/pages/Dashboard.tsx`, `src/pages/Projects.tsx`, `src/pages/ProjectDetail.tsx`): submission counts, language breakdowns, risk badges, and similarity distributions via Recharts.
- **Suspicious Pair Queue & Side-by-Side Viewer** (`src/pages/SuspiciousPairs.tsx`, `src/pages/Comparison.tsx`): ranked risk queue opening directly into synchronized file diffs.
- **Archive Ingestion** (`src/pages/Upload.tsx`): client-side ZIP extraction via `jszip` with local persistence (`src/services/storage.ts`).

## Tech stack

- **Frontend:** React 18, TypeScript, Vite, React Router DOM, TanStack Query
- **UI & Charts:** Tailwind CSS, shadcn/ui (Radix UI), Lucide Icons, Recharts
- **Parsing & Testing:** JSZip, Zod, Vitest, Testing Library, `fake-indexeddb`

## Quick start

```bash
git clone https://github.com/NEXUS-888/code-sentinel.git
cd code-sentinel
npm install
npm run dev
```

Open `http://localhost:8080` in your browser.

## Scripts

```bash
npm run dev       # Start Vite dev server
npm run build     # Production build
npm run preview   # Preview production build locally
npm run test      # Run Vitest unit & integration test suite
npm run lint      # ESLint checks
```

## Test coverage

Five Vitest suites live alongside the code they test:

- `src/services/__tests__/analysisEngine.test.ts`
- `src/services/__tests__/api.test.ts`
- `src/services/__tests__/storage.test.ts`
- `src/components/common/__tests__/RiskBadge.test.tsx`
- `src/components/common/__tests__/SimilarityBar.test.tsx`

## License

MIT License
