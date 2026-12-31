# Upgrade project export

This source archive includes the current Upgrade application, Google sign-in UI and logic, simplified task/habit amount fields, notification tests, and multiple custom and habit-linked streaks. It includes tests, the dependency lockfile, database migration files, and original artwork.

## Local development

1. Install Bun and run `bun install` in this folder.
2. Copy `.env.example` to `.env` and fill in your own public configuration values. The archive deliberately excludes the current environment file and private credentials.
3. Run `bun run dev`.

The app requires Lovable Cloud configuration and a compatible hosting environment. This is a source export, not a complete offline or independent deployment. Google OAuth provider configuration, journal-photo storage, private server credentials, and the authenticated hourly reminder schedule are managed separately and are not provisioned by unzipping the source. Keep private credentials on the server only.

## Assets

The original artwork is included under `public/export-assets/`. The exported asset pointers use these local copies so the artwork does not depend on Lovable asset URLs. The running project is unchanged.

## Data

Migration files describe the app schema. This ZIP does not contain live tasks, journals, streak records, account identities, uploaded journal photos, or private secrets. Existing data from the original imported project was not provided. This is not a database backup.

Installed dependencies, build output, caches, and Git repository metadata are excluded.
