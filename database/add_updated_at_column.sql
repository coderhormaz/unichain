-- Add updated_at column to degree_students table
-- Run this in your Supabase SQL Editor

-- Add the column if it doesn't exist
ALTER TABLE degree_students 
ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();

-- Create a trigger to automatically update the updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Drop the trigger if it exists (to avoid errors on re-run)
DROP TRIGGER IF EXISTS update_degree_students_updated_at ON degree_students;

-- Create the trigger
CREATE TRIGGER update_degree_students_updated_at
    BEFORE UPDATE ON degree_students
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Set updated_at = created_at for existing records where updated_at is NULL
UPDATE degree_students 
SET updated_at = created_at 
WHERE updated_at IS NULL;

-- Verify the changes
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns
WHERE table_name = 'degree_students'
ORDER BY ordinal_position;
