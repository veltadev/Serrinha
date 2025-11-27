# Welcome to your Lovable project

## Project info

**URL**: https://lovable.dev/projects/8e1e5b14-33ad-40e0-9a41-510277eaf4db

## How can I edit this code?

There are several ways of editing your application.

**Use Lovable**

Simply visit the [Lovable Project](https://lovable.dev/projects/8e1e5b14-33ad-40e0-9a41-510277eaf4db) and start prompting.

Changes made via Lovable will be committed automatically to this repo.

**Use your preferred IDE**

If you want to work locally using your own IDE, you can clone this repo and push changes. Pushed changes will also be reflected in Lovable.

The only requirement is having Node.js & npm installed - [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating)

Follow these steps:

```sh
# Step 1: Clone the repository using the project's Git URL.
git clone <YOUR_GIT_URL>

# Step 2: Navigate to the project directory.
cd <YOUR_PROJECT_NAME>

# Step 3: Install the necessary dependencies.
npm i

# Step 4: Start the development server with auto-reloading and an instant preview.
npm run dev
```

**Edit a file directly in GitHub**

- Navigate to the desired file(s).
- Click the "Edit" button (pencil icon) at the top right of the file view.
- Make your changes and commit the changes.

**Use GitHub Codespaces**

- Navigate to the main page of your repository.
- Click on the "Code" button (green button) near the top right.
- Select the "Codespaces" tab.
- Click on "New codespace" to launch a new Codespace environment.
- Edit files directly within the Codespace and commit and push your changes once you're done.

## What technologies are used for this project?

This project is built with:

- Vite
- TypeScript
- React
- shadcn-ui
- Tailwind CSS

## What does the app do now?

- Create Serrinha projects with name, description, and optional timeline fields.
- Edit an existing project from the Project Settings screen.
- Add project tasks, set owners, dates, dependencies, and priorities.
- View and edit every task from a consolidated list.
- Visualize scheduled work on a single Gantt chart (tasks appear once start & due dates are set).

Add a `.env` (or `.env.local`) file with the Supabase credentials before running `npm run dev`:

```
VITE_SUPABASE_URL=https://<project>.supabase.co
VITE_SUPABASE_ANON_KEY=...
```

## How can I deploy this project?

Simply open [Lovable](https://lovable.dev/projects/8e1e5b14-33ad-40e0-9a41-510277eaf4db) and click on Share -> Publish.

## Can I connect a custom domain to my Lovable project?

Yes, you can!

To connect a domain, navigate to Project > Settings > Domains and click Connect Domain.

Read more here: [Setting up a custom domain](https://docs.lovable.dev/features/custom-domain#custom-domain)

## Exporting the Supabase data model

Use the Python helper in `scripts/export_supabase_data_model.py` to snapshot your Supabase metadata (tables, views, enums, foreign keys and functions).

1. Install the only dependency: `pip install requests`.
2. Provide your project URL and service role key via environment variables or flags:

   ```sh
   SUPABASE_URL=https://<project>.supabase.co \
   SUPABASE_SERVICE_ROLE_KEY=<service-role-key> \
   python scripts/export_supabase_data_model.py --output supabase_data_model.json
   ```

The script writes a JSON file containing the metadata as returned by the Supabase `pg_meta` endpoints. Use a service role key because the metadata endpoints require elevated permissions.
