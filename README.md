# Éclora

**L'espace où les filles grandissent en confiance.**

Éclora est une plateforme éducative et interactive dédiée à la connaissance de soi, à la confiance, aux relations saines, à la protection de l'intimité et au développement personnel.

## Product principles

- Mobile-first, accessible and welcoming experience.
- Practical learning through guided journeys, lessons, media, quizzes and exercises.
- Privacy by design: collect only what is necessary.
- Strong safeguards for younger users; no unrestricted member-to-member private messaging.
- Health and other sensitive educational content must be reviewed by qualified professionals.
- Free access to essential safety and health information.

## Planned architecture

- **Frontend:** Next.js, React, TypeScript, Tailwind CSS.
- **Backend:** Node.js, Express.js, TypeScript, REST API.
- **Database:** PostgreSQL (Supabase) with Prisma.
- **Media:** Cloudinary for images, audio and video.
- **Deployment:** Vercel for the frontend; backend hosting to be selected.
- **Repository:** pnpm workspaces monorepo.

## Repository structure

```text
frontend/       Next.js application
backend/        Express API
packages/       Shared types and validation schemas
supabase/       SQL migrations and database configuration
docs/           Architecture, security and product documentation
```

## Development status

The technical foundation and first member-space prototype are in place. Supabase authentication, the Prisma data model, initial catalogue/profile/progress API routes and a frontend API client have been added. The member interface still contains preview content. The CMS, age-based access controls, persistent private journal, Cloudinary delivery, payments, production deployment and end-to-end tests remain to be completed. See [the implementation status](docs/etat-avancement.md) and [the owner setup guide](docs/guide-demarrage-proprietaire.md).

## Important

Do not commit secrets, API keys, private user data or production credentials. Use environment variables and keep local environment files out of Git.
