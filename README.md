# BriefReady 360

BriefReady 360 is an intelligent scope-auditing platform designed for freelancers to transform vague client communications into structured project briefs. By identifying missing requirements and commercial risks early, it helps freelancers prevent scope creep and quote accurately.

## What We Built

We built a robust, demo-ready web application that acts as a scope-auditing engine. It automatically parses client messages to flag critical information gaps and generates actionable project documentation, all while maintaining a user-first, private-by-design architecture.

## Workflow

1. **Input**: User pastes a client message into the application.
2. **Analysis**: The app runs a rule-based engine to classify requirements (Confirmed, Unclear, Missing) and detect commercial risks.
3. **Refinement**: User uses the "Scope Control" and "Handover" panels to set project boundaries and acceptance criteria.
4. **Communication**: The app generates a professional, ready-to-send email draft to clarify missing points with the client.
5. **Tracking**: Projects are saved locally with full version history and diff tracking to manage scope evolution.

## Key Features

### Core Audit Engine
* **Intelligent Scope Audit**: Analyzes text to flag scope gaps and missing commercial terms with priority scoring.
* **Commercial Risk Detection**: Auto-detects vague project parameters (e.g., "ASAP", missing budget, undefined payments).
* **Scope Control & Handover**: Structured panels to define clear boundaries, assumptions, and acceptance criteria.
* **Commercial Completeness Tracker**: Real-time progress bar to ensure financial and logistical terms are locked in before quoting.
* **Version Control**: Built-in save system with diff views to track project scope changes.
* **Communication Suite**: Auto-generated clarification emails based on missing requirements.

### New Features (Major Improvements)
* **Professional Dashboard**: Overview with key metrics (completed audits, saved drafts, pending decisions, average clarity score), recent projects, and quick action cards.
* **Secure User Authentication**: Full signup/login/logout flow with individual accounts, profile management, and password reset. Supports Supabase Auth when configured, with secure localStorage demo mode as fallback.
* **Multi-Format Export**: Save, edit, revisit, and download generated work as PDF, DOCX, or Markdown.
* **Responsive Design & Dark/Light Mode**: Fully responsive layout for mobile, tablet, and desktop with persistent theme toggle and smooth transitions.
* **Intelligent AI Suggestions**: Real-time recommendations for missing critical items, budget warnings, timeline gaps, content ownership, design references, scope risks, and commercial completeness.

## Technologies Used

* **Frontend**: React 18, TypeScript, Tailwind CSS v4, Vite.
* **Routing**: React Router DOM v7.
* **Authentication**: Supabase Auth (optional) with localStorage fallback.
* **Export**: jsPDF (PDF), HTML-based DOCX generation, Markdown.
* **Icons**: Lucide React.
* **Storage**: Local-first architecture utilizing `localStorage` for secure, private browser-based data persistence.
* **Analysis Engine**: A custom Regex-based rule engine optimized for commercial scope identification.
* **Version Control**: Custom diff algorithm for tracking and visualizing brief evolution.

## Project Structure

* `src/App.tsx`: Main application with dashboard, auth flow, project management, and audit workspace.
* `src/analyse.ts`: Analysis engine containing classification rules and scope evaluation logic.
* `src/lib/auth.tsx`: Authentication provider with Supabase integration and demo mode.
* `src/lib/supabase.ts`: Supabase client setup and auth helpers.
* `src/lib/export.ts`: Multi-format export utilities (PDF, DOCX, Markdown).
* `src/lib/utils.ts`: Shared utilities (risk detection, commercial stats, text parsing, diff algorithm).
* `src/components/ThemeToggle.tsx`: Dark/Light/System theme toggle component.
* `src/components/RecentActivity.tsx`: Dashboard components for activity feed and quick actions.
* `src/components/IntelligentSuggestions.tsx`: AI-powered suggestion engine for audit improvements.
* `src/types.ts`: TypeScript type definitions.
* `src/index.css`: Tailwind CSS global styles, design tokens, and dark mode support.
* `src/main.tsx`: App entry point with BrowserRouter.

## Feasibility & Impact

* **Feasibility**: High. The project uses a local-first architecture, removing the need for complex backend infrastructure, making it highly portable and deployable.
* **Impact**: Empowers freelancers to professionalize their client onboarding, reduce scope creep, and significantly cut down time spent on manual brief drafting.

## Future Potential

* **LLM Integration**: Replacing the rule-based engine with an LLM for deeper, context-aware scope analysis.
* **Supabase Integration**: Enabling real-time sync across devices and team collaboration features.
* **Template Marketplace**: Allowing users to create, share, and import their own project-specific scope checklists.

## Testing & Quality Assurance

The application underwent rigorous integration testing of the audit flow, ensuring that even ambiguous client messages trigger the appropriate risk flags. The UI maintains type safety through TypeScript, and the build pipeline ensures optimized production bundles.

## Conclusion

BriefReady 360 solves a critical pain point in the freelancing lifecycle. By shifting the focus from "reactive guessing" to "proactive auditing," it turns every freelancer into a project manager.

## Target Users

* **Freelancers**: Designers, developers, and writers handling project-based client work.
* **Small Agencies**: Teams needing a standardized onboarding workflow for new client requests.

## Getting Started

### Prerequisites
- Node.js 18+

### Installation
```bash
npm install
```

### Development
```bash
npm run dev
```

### Production Build
```bash
npm run build
```

### Supabase Integration (Optional)
To enable cloud synchronization and persistent accounts:
1. Create a Supabase project at [supabase.com](https://supabase.com)
2. Add environment variables:
   - `VITE_SUPABASE_URL` — Your Supabase project URL (e.g., `https://xyz.supabase.co`)
   - `VITE_SUPABASE_KEY` — Your Supabase `anon` public API key
3. Deploy to Netlify/Vercel with these environment variables set in the platform's environment configuration

Without Supabase credentials, the app runs in secure demo mode with full functionality using localStorage.

---

## Configuration & External Services

### Required Environment Variables
| Variable | Description | Required | Source |
|----------|-------------|----------|--------|
| `VITE_SUPABASE_URL` | Supabase project URL | Optional (for cloud sync) | [Supabase Dashboard → Settings → API](https://supabase.com/dashboard) |
| `VITE_SUPABASE_KEY` | Supabase `anon` public key | Optional (for cloud sync) | [Supabase Dashboard → Settings → API](https://supabase.com/dashboard) |

### External Libraries & Sources Used
All dependencies are installed via npm and bundled at build time — no runtime CDN calls.

| Package | Version | Purpose | License | Source |
|---------|---------|---------|---------|--------|
| `react` / `react-dom` | 18.3.1 | UI framework | MIT | [npm](https://www.npmjs.com/package/react) |
| `typescript` | 5.6.0 | Static typing | Apache-2.0 | [npm](https://www.npmjs.com/package/typescript) |
| `vite` | 6.x | Build tool & dev server | MIT | [npm](https://www.npmjs.com/package/vite) |
| `@vitejs/plugin-react` | 4.3.0 | React Fast Refresh | MIT | [npm](https://www.npmjs.com/package/@vitejs/plugin-react) |
| `tailwindcss` | 4.x | Utility-first CSS | MIT | [npm](https://www.npmjs.com/package/tailwindcss) |
| `@tailwindcss/vite` | 4.x | Vite plugin for Tailwind v4 | MIT | [npm](https://www.npmjs.com/package/@tailwindcss/vite) |
| `react-router-dom` | 7.18.8 | Client-side routing | MIT | [npm](https://www.npmjs.com/package/react-router-dom) |
| `@supabase/supabase-js` | 2.121.0 | Supabase client (auth, DB) | MIT | [npm](https://www.npmjs.com/package/@supabase/supabase-js) |
| `lucide-react` | 1.98.0 | Icon library | ISC | [npm](https://www.npmjs.com/package/lucide-react) |
| `clsx` | 2.1.1 | Conditional classNames | MIT | [npm](https://www.npmjs.com/package/clsx) |
| `tailwind-merge` | 3.7.3 | Merge Tailwind classes | MIT | [npm](https://www.npmjs.com/package/tailwind-merge) |
| `jspdf` | 4.2.1 | PDF generation | MIT | [npm](https://www.npmjs.com/package/jspdf) |
| `docx` | 9.24.0 | DOCX generation (unused at runtime — HTML fallback used) | MIT | [npm](https://www.npmjs.com/package/docx) |
| `framer-motion` | 15.1.0 | Animations (installed, available for future use) | MIT | [npm](https://www.npmjs.com/package/framer-motion) |

### No External API Calls at Runtime
- **No LLM/OpenAI/Anthropic keys** — analysis is 100% client-side regex rules
- **No analytics/tracking** — privacy-first, no telemetry
- **No CDN dependencies** — all CSS/JS bundled by Vite
- **Supabase only used if credentials provided** — otherwise pure localStorage demo

### License
MIT License — see [LICENSE](LICENSE) for details (add if needed).