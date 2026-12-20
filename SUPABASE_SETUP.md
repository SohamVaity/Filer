# Supabase Setup Guide for Filer

This guide walks you through setting up Supabase authentication and file storage for the Filer PDF toolkit.

## 1. Create a Supabase Project

1. Go to [supabase.com](https://supabase.com) and create a new project.
2. Wait for the project to finish initializing.
3. Go to **Settings → API** to get your:
   - Project URL
   - Anon/Public key

## 2. Configure Environment Variables

Create a `.env` file in the project root:

```env
REACT_APP_SUPABASE_URL=https://your-project-id.supabase.co
REACT_APP_SUPABASE_ANON_KEY=your-anon-key-here
```

Restart the development server after creating `.env` so the variables are picked up.

## 3. Set Up the Database

Open the **SQL Editor** in your Supabase dashboard and run the contents of [`supabase-setup.sql`](supabase-setup.sql). This will:

- Create the `uploaded_files` table for tracking user uploads
- Enable Row Level Security (RLS) so users can only access their own files
- Create the `user-files` storage bucket for file storage
- Add storage policies for upload/view/delete operations

The table schema:

| Column | Type | Description |
|--------|------|-------------|
| `id` | UUID | Primary key |
| `user_id` | UUID | References `auth.users(id)` |
| `file_name` | TEXT | Name of the uploaded file |
| `file_type` | TEXT | Type of operation (merged, split, compressed, etc.) |
| `file_url` | TEXT | Public URL to the stored file |
| `original_files` | TEXT | Source files (for merge operations) |
| `created_at` | TIMESTAMPTZ | Upload timestamp |

## 4. Storage Bucket Setup

The SQL script includes an `INSERT INTO storage.buckets` statement (commented out) to create the `user-files` bucket with public access. If your Supabase project doesn't allow bucket creation via SQL, create it manually:

1. Go to **Storage** in the Supabase dashboard.
2. Click **Create bucket**.
3. Name it `user-files`.
4. Set **Public bucket** to `true`.

The storage policies in `supabase-setup.sql` will then apply to this bucket.

## 5. Authentication Settings

In the Supabase dashboard:

1. Go to **Authentication → Settings**.
2. Under **Site URL**, add `http://localhost:3000` (for development).
3. Under **Redirect URLs**, add `http://localhost:3000` (and your production URL).
4. Optionally enable/disable email confirmation under **Authentication → Email Templates**.

If email confirmation is enabled, new users must verify their email before logging in.

## 6. Run the App

```bash
npm install
npm start
```

Open [http://localhost:3000](http://localhost:3000).

If Supabase credentials are not configured, the app runs in **demo mode** — authentication and file storage fall back to localStorage, and uploads are not persisted to Supabase.

## Files

- `supabase-setup.sql` — SQL to run in the Supabase SQL Editor
- `.env` — Your Supabase credentials (create this, it is gitignored)
- `src/supabase.js` — Supabase client initialization
- `src/context/AuthContext.jsx` — Authentication context provider
