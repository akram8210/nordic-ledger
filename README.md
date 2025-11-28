# NordicLedger AI

A Swedish accounting application built with React, TypeScript, Vite, Tailwind CSS, and Google Gemini AI.

## Features

- **React + TypeScript** – Modern UI development with type safety
- **Vite** – Lightning-fast build tool with HMR
- **Tailwind CSS** – Utility-first CSS framework with `@tailwindcss/postcss`
- **React Router** – Client-side routing
- **Recharts** – Chart and data visualization
- **Lucide React** – Icon library
- **Google Gemini AI** – AI-powered accounting assistant (via `@google/genai`)

## Getting Started

### Prerequisites

- Node.js 18+ (npm or yarn)
- Google Gemini API key (for AI features)

### Installation

```bash
npm install
```

### Development

Start the dev server:

```bash
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

### Build

Create an optimized production build:

```bash
npm run build
```

### Preview

Preview the production build locally:

```bash
npm run preview
```

## Project Structure

```
src/
├── components/      # Reusable React components
├── pages/          # Page components for routing
├── services/       # API and external service integrations
├── App.tsx         # Root app component
├── main.tsx        # Vite entry point
├── index.css       # Global styles with Tailwind directives
└── constants.ts    # App constants
```

## Styling

This project uses Tailwind CSS for styling with PostCSS integration.

### Tailwind CSS Setup

- `tailwind.config.cjs` – Tailwind configuration with content paths
- `postcss.config.cjs` – PostCSS configuration using `@tailwindcss/postcss`
- `src/index.css` – Tailwind directives (`@tailwind` statements)

## License

MIT
