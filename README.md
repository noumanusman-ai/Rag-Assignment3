# ArborVect

A Retrieval-Augmented Generation (RAG) application built with SvelteKit. Upload documents (PDF/TXT), semantically chunk and embed them, and chat with an AI that uses your document context to generate accurate responses.

## Features

- **Document Management** — Upload PDF and text files, automatic semantic chunking and vector embedding
- **AI Chat with RAG** — Chat with Google Gemini using context retrieved from your uploaded documents
- **Vector Search** — pgvector-powered similarity search over document embeddings (384-dim, all-MiniLM-L6-v2)
- **Authentication** — Email/password with verification, GitHub OAuth, Google OAuth (Better Auth)
- **Admin Panel** — User management, document oversight, system statistics
- **Shareable Chats** — Generate public links to share chat sessions
- **Streaming Responses** — Real-time AI response streaming via SSE

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | SvelteKit 2, Svelte 5, Tailwind CSS 4 |
| Backend | SvelteKit API routes, TypeScript |
| Database | PostgreSQL 16 + pgvector |
| ORM | Drizzle ORM |
| Auth | Better Auth (email, GitHub, Google) |
| LLM | Google Gemini via Vercel AI SDK |
| Embeddings | Python FastAPI microservice (sentence-transformers) |
| Email | Nodemailer (Gmail SMTP) |

## Architecture

```
┌─────────────┐     ┌──────────────────┐     ┌───────────────────┐
│   Browser    │────▶│   SvelteKit App  │────▶│  PostgreSQL +     │
│  (Svelte 5)  │◀────│   (API Routes)   │◀────│  pgvector         │
└─────────────┘     └────────┬─────────┘     └───────────────────┘
                             │
                    ┌────────┴─────────┐
                    ▼                  ▼
            ┌──────────────┐   ┌──────────────┐
            │ Google Gemini│   │  Embed API   │
            │   (LLM)     │   │  (FastAPI)   │
            └──────────────┘   └──────────────┘
```

**RAG Flow:**
1. Upload a PDF/TXT file → text extracted
2. Text sent to embedding service → semantic chunking + vector embeddings
3. Chunks + embeddings stored in PostgreSQL (pgvector)
4. User sends a chat message → query embedded
5. pgvector similarity search retrieves top relevant chunks
6. Chunks passed as context to Gemini → streamed response

## Prerequisites

- **Node.js** 18+
- **Docker & Docker Compose**
- **Google Gemini API key** — [Get one here](https://aistudio.google.com/)
- **Gmail App Password** (for email verification) — [Generate here](https://myaccount.google.com/apppasswords)
- GitHub/Google OAuth credentials (optional, for social login)

## Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/your-username/arborvect.git
cd arborvect
```

### 2. Set up environment variables

```bash
cp .env.example .env
```

Edit `.env` with your values:

```env
# Database (local Docker setup)
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/rag_app

# Auth — generate a random secret: openssl rand -base64 32
BETTER_AUTH_SECRET="your-random-secret"
BETTER_AUTH_URL=http://localhost:5173

# OAuth (optional)
GITHUB_CLIENT_ID=""
GITHUB_CLIENT_SECRET=""
GOOGLE_CLIENT_ID=""
GOOGLE_CLIENT_SECRET=""

# Email (Gmail SMTP)
SMTP_USER="your-email@gmail.com"
SMTP_APP_PASSWORD="your-app-password"

# Google Gemini
GOOGLE_GENERATIVE_AI_API_KEY="your-gemini-api-key"

# Embedding service
EMBED_API_URL=http://localhost:8000
```

### 3. Start infrastructure services

```bash
docker-compose up -d
```

This starts:
- **PostgreSQL 16** with pgvector extension on port `5432`
- **Embedding API** (FastAPI + sentence-transformers) on port `8000`

Verify the embedding service is healthy:

```bash
curl http://localhost:8000/health
```

### 4. Install dependencies

```bash
npm install
```

### 5. Initialize the database

```bash
npm run db:push
```

### 6. Seed admin user (optional)

```bash
npm run db:seed
```

Creates a default admin account:
- **Email:** `admin@example.com`
- **Password:** `admin123`

> Change these credentials immediately in production.

### 7. Start the dev server

```bash
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

## Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start development server |
| `npm run build` | Build for production |
| `npm run preview` | Preview production build locally |
| `npm run check` | Run TypeScript and Svelte type checking |
| `npm run check:watch` | Type checking in watch mode |
| `npm run db:generate` | Generate Drizzle migration files from schema changes |
| `npm run db:push` | Push schema changes to the database |
| `npm run db:seed` | Seed the database with an admin user |

## Project Structure

```
arborvect/
├── src/
│   ├── routes/
│   │   ├── (app)/                  # Protected routes (auth required)
│   │   │   ├── dashboard/          # Main dashboard
│   │   │   │   ├── documents/      # Document upload & management
│   │   │   │   └── chat/           # Chat interface
│   │   │   └── admin/              # Admin panel (users, documents, stats)
│   │   ├── api/
│   │   │   ├── chat/               # Chat streaming + session CRUD
│   │   │   ├── documents/          # Document upload & retrieval
│   │   │   └── admin/              # Admin endpoints
│   │   ├── auth/                   # Auth pages (verify, reset password)
│   │   ├── signin/                 # Sign in page
│   │   ├── signup/                 # Sign up page
│   │   └── share/[shareId]/        # Public shared chat view
│   └── lib/
│       ├── server/
│       │   ├── schema.ts           # Drizzle ORM database schema
│       │   ├── db.ts               # Database connection
│       │   ├── auth.ts             # Better Auth configuration
│       │   ├── embed.ts            # Embedding service client
│       │   ├── retrieval.ts        # Vector similarity search
│       │   └── mail.ts             # Email utilities
│       ├── components/             # Svelte UI components
│       └── auth-client.ts          # Client-side auth
├── embed-api/                      # Python embedding microservice
│   ├── main.py                     # FastAPI app
│   ├── Dockerfile
│   └── requirements.txt
├── scripts/
│   └── seed.ts                     # Database seed script
├── drizzle/                        # Generated migrations
├── docker-compose.yml              # Local dev services
├── drizzle.config.ts               # Drizzle ORM config
├── svelte.config.js                # SvelteKit config
└── package.json
```

## Database Schema

| Table | Purpose |
|---|---|
| `user` | User accounts (name, email, role) |
| `account` | Auth provider credentials |
| `session` | Active login sessions |
| `verification` | Email verification tokens |
| `document` | Uploaded document metadata & status |
| `document_chunk` | Text chunks with 384-dim vector embeddings |
| `chat_session` | Conversation sessions with document scoping |
| `chat_message` | Messages with source references (supports branching) |

## API Endpoints

### Chat
- `POST /api/chat` — Stream AI response with RAG context
- `GET /api/chat/sessions` — List chat sessions
- `POST /api/chat/sessions` — Create a new session
- `GET /api/chat/sessions/[id]` — Get session with messages
- `PUT /api/chat/sessions/[id]` — Update session
- `DELETE /api/chat/sessions/[id]` — Delete session
- `POST /api/chat/sessions/[id]/share` — Toggle session sharing

### Documents
- `POST /api/documents` — Upload a document (multipart/form-data)
- `GET /api/documents/[id]` — Get document details
- `DELETE /api/documents/[id]` — Delete document and its chunks

### Admin
- `GET /api/admin/users` — List all users
- `GET /api/admin/stats` — System statistics
- `PUT /api/admin/users/[id]` — Update user
- `DELETE /api/admin/users/[id]` — Delete user

### Embedding Service (port 8000)
- `POST /semantic-chunk` — Chunk text and generate embeddings
- `POST /embed-query` — Embed a query string
- `POST /embed` — Batch embed texts
- `GET /health` — Health check

## Deployment

### Production Build

```bash
npm run build
```

SvelteKit uses `adapter-auto` which auto-detects the deployment target (Vercel, Netlify, Node.js, etc.). To target a specific platform, install the corresponding adapter:

```bash
# Vercel
npm i -D @sveltejs/adapter-vercel

# Node.js (self-hosted)
npm i -D @sveltejs/adapter-node

# Netlify
npm i -D @sveltejs/adapter-netlify
```

Update `svelte.config.js` to use your chosen adapter.

### Deployment Checklist

1. **Database** — Provision a PostgreSQL instance with pgvector support (e.g., [Neon](https://neon.tech), [Supabase](https://supabase.com), or self-hosted)
2. **Embedding Service** — Deploy the `embed-api/` container to a container platform (Cloud Run, Railway, Fly.io, etc.)
3. **Environment Variables** — Set all `.env` variables on your hosting platform
4. **Auth URLs** — Update `BETTER_AUTH_URL` to your production domain
5. **OAuth Callbacks** — Update GitHub/Google OAuth callback URLs to `https://yourdomain.com/api/auth/callback/github` (and `/google`)
6. **SMTP** — Configure email credentials for production
7. **Admin Account** — Run `npm run db:seed` or create an admin manually, then change default credentials
8. **SSL** — Ensure HTTPS is enabled for all production traffic

### Docker Deployment (Self-Hosted)

For a fully containerized deployment, use the provided `docker-compose.yml` as a starting point and add a service for the SvelteKit app using `adapter-node`:

```yaml
# Add to docker-compose.yml
app:
  build: .
  ports:
    - "3000:3000"
  environment:
    - DATABASE_URL=postgresql://postgres:your-password@db:5432/rag_app
    - EMBED_API_URL=http://embed-api:8000
    # ... other env vars
  depends_on:
    db:
      condition: service_healthy
    embed-api:
      condition: service_healthy
```

## Troubleshooting

| Issue | Solution |
|---|---|
| Embedding service won't start | Ensure Docker has enough memory allocated (model needs ~500MB). Check logs: `docker-compose logs embed-api` |
| Database connection fails | Verify PostgreSQL is running: `docker-compose ps`. Check `DATABASE_URL` format |
| pgvector extension missing | The Docker image `pgvector/pgvector:pg16` includes it. For external databases, run `CREATE EXTENSION IF NOT EXISTS vector;` |
| OAuth callback errors | Ensure `BETTER_AUTH_URL` matches your app URL exactly (including port for local dev) |
| Email verification not sending | Verify Gmail App Password is correct and 2FA is enabled on the Gmail account |
| PDF upload fails | Check that the embedding service is healthy at `/health` and the file is a valid PDF |

## Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/my-feature`
3. Make your changes
4. Run type checking: `npm run check`
5. Commit your changes: `git commit -m 'Add my feature'`
6. Push to the branch: `git push origin feature/my-feature`
7. Open a Pull Request

## License

This project is licensed under the MIT License — see below for details.

```
MIT License

Copyright (c) 2026 ArborVect

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```
