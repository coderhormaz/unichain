# Adding updated_at Column to degree_students

## Issue
The `degree_students` table is missing the `updated_at` column, causing the edit feature to fail when trying to track changes.

## Solution
Run the SQL migration to add the `updated_at` column with automatic timestamp updates.

## Steps to Fix

### Option 1: Using Supabase Dashboard (Recommended)

1. Go to your Supabase project dashboard
2. Click on **SQL Editor** in the left sidebar
3. Click **New Query**
4. Copy and paste the contents of `database/add_updated_at_column.sql`
5. Click **Run** (or press Ctrl+Enter)
6. Verify the column was added successfully

### Option 2: Using Supabase CLI

```bash
# Make sure you're in the project directory
cd C:\Users\Hormaz\Downloads\UniChain-internal-hackathon

# Apply the migration
supabase db push
```

### Option 3: Quick Manual Fix

If you just want to add the column quickly:

1. Go to Supabase Dashboard → SQL Editor
2. Run this single command:

```sql
ALTER TABLE degree_students 
ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();

UPDATE degree_students 
SET updated_at = created_at 
WHERE updated_at IS NULL;
```

## Verification

After running the migration, verify it worked:

```sql
-- Check the table structure
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns
WHERE table_name = 'degree_students'
ORDER BY ordinal_position;

-- You should see:
-- updated_at | timestamp with time zone | YES | now()
```

## Testing

1. Refresh your browser (F5)
2. Go to the degree page
3. Click "Edit Students"
4. Make a change to a student
5. Save changes
6. Check the console - should see "✅ Successfully updated [name]"
7. Verify the green "✓ Updated" badge appears

## What This Does

- ✅ Adds `updated_at` column to store when records were last modified
- ✅ Creates a PostgreSQL trigger to automatically update the timestamp
- ✅ Sets initial values for existing records (using `created_at`)
- ✅ Enables proper change tracking

## Troubleshooting

### "Column already exists"
If you get this error, the column might already exist. Verify with:
```sql
SELECT column_name FROM information_schema.columns 
WHERE table_name = 'degree_students';
```

### "Permission denied"
Make sure you're running the query with admin privileges in your Supabase project.

### Still getting errors after adding column
1. Clear browser cache (Ctrl+Shift+Delete)
2. Restart Next.js dev server
3. Check browser console for any other errors

## Alternative: Update Existing setup SQL

If you want to update the main setup file for future deployments:

Edit `supabase_setup.sql` and change the `degree_students` table definition to:

```sql
CREATE TABLE IF NOT EXISTS degree_students (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    degree_program VARCHAR(255) DEFAULT 'Bachelor of Technology',
    specialization VARCHAR(255) DEFAULT 'Computer Science Engineering',
    graduation_year INTEGER DEFAULT EXTRACT(YEAR FROM CURRENT_DATE),
    gpa DECIMAL(3,2) DEFAULT 8.50,
    uploaded_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()  -- ADD THIS LINE
);
```

This ensures new deployments include the column from the start.
