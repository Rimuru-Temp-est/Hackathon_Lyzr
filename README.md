
# Workflow Management Platform

A full-stack workflow management platform that allows users to define workflows, create step executions, track progress, and manage approvals. The application is built with Next.js + React for the frontend and NestJS + PostgreSQL for the backend.

VIDEO LINK: https://www.loom.com/share/ee95d12da8024c56b1a90c878bc3ee20?sid=ec03fa46-bdfc-4288-ba99-f91f9cbf97eb


## Features

- Define workflows with multiple steps (Automated, Human Approval, Conditional, Notification).

- Create workflow instances.

- Execute steps within workflow instances.

- Approve or reject Human Approval steps directly from the dashboard.

- Track status of each step execution (pending, running, completed, approved, rejected).

- Fetch all steps for a workflow and step executions for an instance.

- Expandable tree-like view of workflow steps (planned enhancement).

- Fully responsive UI built with Tailwind CSS.


## Tech Stack

**Client:** 

Next.js (App Router, React 18+)

React Hooks (useState, useEffect)

Tailwind CSS

TypeScript

Lucide Icons

**Server:** 

NestJS (TypeScript)

PostgreSQL (Relational Database)

TypeORM (ORM)

Class-validator

REST APIs

Node.js + Express under the hood



## Repository Structure

workflow-platform/

├── backend/

│   ├── src/

│   │   ├── modules/

│   │   │   ├── workflows/           # Workflow definitions and instance modules

│   │   │   ├── steps/               # Step definitions and step executions

│   │   │   └── common/              # Shared enums, interfaces, utils

│   │   ├── main.ts                  # NestJS bootstrap

│   │   └── app.module.ts

│   └── package.json

├── frontend/

│   ├── app/

│   │   ├── instances/               # Instance details pages

│   │   ├── workflows/               # Workflow definition pages

│   │   ├── components/              # Shared React components

│   │   └── hooks/                   # Custom hooks like useStepExecutions

│   ├── public/

│   ├── package.json

│   └── tsconfig.json

└── README.md

## Backend Setup


Environment Variables

Create a .env file in backend/:

DATABASE_URL=postgres://USER:PASSWORD@localhost:5432/workflowdb
PORT=3000

you will also need a smtp account and a password:

# ---------------- SMTP Configuration ----------------
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your.email@gmail.com
SMTP_PASS=your-app-password
SMTP_FROM="Workflow System <your.email@gmail.com>"

# ---------------- Application ----------------
NODE_ENV=development
PORT=3000

# Email Config
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=465
EMAIL_USER=your email
EMAIL_PASS=your password
EMAIL_FROM="Workflow System <devdatta.a.wagh@gmail.com>"


## Install:

cd backend

npm install

npm run start:dev

## Frontend Setup:

Environment Variables

Create .env.local in frontend/:

NEXT_PUBLIC_API_BASE_URL=http://localhost:3000

## Installation:

cd frontend
npm install


## Running the Frontend:

npm run dev


