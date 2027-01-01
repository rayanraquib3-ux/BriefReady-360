# BriefReady 360

BriefReady 360 is a scope-auditing tool built for freelancers to professionalize the client onboarding process. It transforms vague client messages into structured project briefs, identifies commercial risks, and helps freelancers avoid scope creep.

## Key Features

*   **Smart Scope Auditing**: Automatically analyzes client messages to identify confirmed, unclear, or missing requirements based on a rule-based engine.
*   **Commercial Completeness Tracking**: Visual progress tracker to ensure all critical commercial terms (budget, deadline, platform, shipping, etc.) are confirmed before quoting.
*   **Risk Detection**: Instantly flags vague scope inputs, missing deadlines, and undefined responsibilities.
*   **Scope Control**: Built-in panels for defining "In Scope," "Out of Scope," and project assumptions.
*   **Professional Handover**: Generates acceptance criteria and "client must provide" lists to ensure clear project finalization.
*   **Client Clarification**: Auto-generates a professional email draft for the freelancer to send back to the client to clear up open points.
*   **Version History**: Save project versions and use the built-in diff viewer to track changes over the project lifecycle.
*   **Data Privacy**: Designed as a demo-first tool where all audits and projects are stored securely in the browser.

## Built With

*   [Vite](https://vitejs.dev/) + [React 18](https://react.dev/)
*   [TypeScript](https://www.typescriptlang.org/)
*   [Tailwind CSS v4](https://tailwindcss.com/)

## Getting Started

1.  **Clone the repository:**
    ```bash
    git clone https://github.com/rayanraquib3-ux/BriefReady-360.git
    ```
2.  **Install dependencies:**
    ```bash
    npm install
    ```
3.  **Run locally:**
    ```bash
    npm run dev
    ```

## Hackathon Testing Paths

*   **Happy Path**: Paste a detailed client brief. Observe 100% Commercial Completeness and clear, ready-to-quote project documentation.
*   **Unhappy Path**: Paste a vague, one-sentence request. Observe the Risk Flags highlighting critical missing info and use the auto-generated email draft to initiate professional clarification.
*   **Scope Management**: Edit the "In/Out of Scope" sections and use the Version History feature to track project evolution.
