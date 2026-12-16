# AI-Powered CRM & Sales Management App

A full-stack Customer Relationship Management (CRM) application built for small sales teams. It helps manage leads, companies, contacts, deals, follow-up tasks, and sales activities from one centralized workspace.

## Project Overview

The application provides role-based CRM access for Admins and Sales Representatives. It includes a sales dashboard and AI-powered assistance for lead summaries and personalized email drafts.

## Core Features

### Authentication and User Management
- Login with secure password hashing.
- Role-based access for Admin and Sales Representative.
- Admin can create, activate, and deactivate sales users.
- Backend authorization and record ownership checks.

### Lead Management
- Create, view, update, and archive leads.
- Search leads by name or email.
- Filter leads by status and source.
- Server-side pagination.
- Track lead priority, source, status, and assigned representative.

### Companies and Contacts
- Manage company information.
- Manage contacts and associate them with companies.
- Connect related CRM records.

### Deals and Sales Pipeline
- Create and manage sales deals.
- Track deal value, expected close date, and assigned representative.
- Track pipeline stages and stage history.
- Support Won and Lost outcomes.

### Tasks and Activities
- Create follow-up tasks linked to CRM records.
- Track pending and completed tasks.
- Record sales activities and notes.

### Dashboard
- View lead statistics and deal pipeline value.
- Track won deal value within a selected date range.
- Monitor pending and overdue tasks.
- View sales representative summaries.

### AI Assistance
- Generate concise AI lead summaries using Google Gemini.
- Generate personalized sales email drafts.
- Allow users to review and edit generated email content.
- AI does not automatically send emails or modify CRM records.

### Automation
- Automatically create a follow-up task when a lead becomes Qualified.
- Use an automation key to prevent duplicate follow-up tasks.

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js, React, TypeScript |
| Styling | Tailwind CSS |
| Backend | NestJS, TypeScript |
| Database | PostgreSQL |
| ORM | Prisma |
| Authentication | JWT, bcryptjs |
| AI Provider | Google Gemini API |
| API Documentation | Swagger |
| Testing | Jest |

## Project Structure

```text
ai-powered-crm/
├── apps/
│   ├── api/
│   │   ├── prisma/
│   │   │   ├── migrations/
│   │   │   ├── schema.prisma
│   │   │   └── seed.ts
│   │   └── src/
│   │       ├── activities/
│   │       ├── ai/
│   │       ├── auth/
│   │       ├── companies/
│   │       ├── contacts/
│   │       ├── dashboard/
│   │       ├── deals/
│   │       ├── leads/
│   │       ├── prisma/
│   │       ├── tasks/
│   │       └── users/
│   └── web/
│       └── app/
├── docs/
│   └── ERD.md
├── .env.example
├── .gitignore
└── README.md
```

## Prerequisites

Install the following before running the project:

- Node.js and npm
- PostgreSQL database
- Google Gemini API key

## Environment Configuration

### Backend

Create `apps/api/.env` and configure:

```env
DATABASE_URL="your-postgresql-connection-string"
PORT=3003
JWT_SECRET="your-long-random-secret"

ADMIN_EMAIL="admin@example.com"
ADMIN_PASSWORD="your-strong-admin-password"

GEMINI_API_KEY="your-gemini-api-key"
GEMINI_MODEL="gemini-3.5-flash-lite"
```

### Frontend

Create `apps/web/.env.local`:

```env
NEXT_PUBLIC_API_URL="http://localhost:3003"
```

Use your own database connection string, secure secrets, admin credentials, and Gemini API key. Never commit real environment files or API keys.

## Installation and Setup

Run the following commands from the project root.

### 1. Install Backend Dependencies

```powershell
cd apps/api
npm install
```

### 2. Generate Prisma Client

```powershell
npx prisma generate
```

### 3. Apply Database Migrations

```powershell
npx prisma migrate deploy
```

### 4. Seed the Database

```powershell
npx prisma db seed
```

The seed process creates the configured demo Admin account and sample CRM data.

### 5. Start the Backend

```powershell
npm run start:dev
```

Backend API:

`http://localhost:3003`

Swagger API documentation:

`http://localhost:3003/docs`

### 6. Start the Frontend

Open a second terminal:

```powershell
cd apps/web
npm install
npm run dev
```

Frontend:

`http://localhost:3000`

## Testing and Build

Run backend tests from `apps/api`:

```powershell
npm test -- --runInBand
```

Build the backend:

```powershell
npm run build
```

Build the frontend from `apps/web`:

```powershell
npm run build
```

## Database Documentation

The database schema and entity relationships are documented in:

`docs/ERD.md`

Prisma migrations are stored in:

`apps/api/prisma/migrations/`

## Security and Responsible AI

- Passwords are stored as secure hashes.
- Secrets and API keys are configured through environment variables.
- Backend routes enforce authentication and role-based permissions.
- Record ownership is checked by the backend.
- AI-generated content must be reviewed by a user.
- Email drafts are not sent automatically.
- Use synthetic demo data for project demonstrations.

## Project Status

The core CRM features, authentication, database integration, dashboard, Gemini AI assistance, user management, and follow-up automation have been implemented.

## License

Developed as an individual software engineering project.
