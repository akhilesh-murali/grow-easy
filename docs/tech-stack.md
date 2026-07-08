# Tech Stack

## Frontend

| Technology | Purpose |
|---|---|
| **Next.js** | React framework with file-based routing and SSR/SSG capabilities |
| **TypeScript** | Type safety across the entire codebase |
| **Tailwind CSS** | Utility-first CSS framework for rapid, responsive UI development |
| **shadcn/ui** | Accessible, customizable React components built on Radix UI |
| **PapaParse** | Client-side CSV parsing (no server needed for preview) |
| **@tanstack/react-table** | Headless UI for building powerful, virtualized tables |
| **@tanstack/react-virtual** | Virtualized rendering for large datasets |

## Backend

| Technology | Purpose |
|---|---|
| **Node.js** | JavaScript runtime |
| **Express** | HTTP server framework |
| **TypeScript** | Type safety |
| **Multer** | File upload handling (minimal — we accept JSON rows) |
| **Pino** | High-performance structured logging |

## AI

| Technology | Purpose |
|---|---|
| **Gemini 1.5 Flash** | LLM for semantic column-to-field mapping |
| **@google/generative-ai** | Official Google AI SDK |
| **Zod** | Schema validation for AI output (never trust the LLM) |
| **p-limit** | Concurrency control for batch AI processing |

## Database

| Technology | Purpose |
|---|---|
| **PostgreSQL** | Primary database |
| **pg** | Node.js PostgreSQL client |
| **UUID** | Primary key generation via `pgcrypto` extension |

## Infrastructure

| Tool | Purpose |
|---|---|
| **Docker Compose** | Local PostgreSQL development environment |
| **Vercel** | Frontend deployment |
| **Railway** | Backend + PostgreSQL deployment |

## Development Tools

| Tool | Purpose |
|---|---|
| **tsx** | TypeScript execution for Node.js (dev mode) |
| **Zod** | Runtime validation of AI output |
| **Pino** | Structured logging |
| **tsup / esbuild** | Production build bundling |

## Why These Choices

- **PapaParse on client**: Preview is instant, no server round-trip needed before user confirms
- **p-limit(3)**: Controls Gemini API concurrency to avoid rate limits while maximizing throughput
- **Zod after AI**: LLMs hallucinate. Zod ensures every record conforms to the CRM schema before storage
- **Pino**: Fastest Node.js logger, JSON output ideal for observability
- **PostgreSQL UUIDs**: Clean, non-sequential IDs suitable for distributed systems and API exposure
