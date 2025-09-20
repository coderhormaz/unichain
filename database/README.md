# Student Results Management System - Database Setup

This folder contains all the SQL scripts and TypeScript functions needed to set up and manage the student results database.

## Database Schema Overview

The database consists of 6 main tables:

1. **branches** - Academic branches/departments (CS, EC, ME, etc.)
2. **semesters** - Semester information (1st, 2nd, etc.)
3. **students** - Student basic information
4. **subjects** - Subject/course information
5. **student_results** - Main results record (GPA, status, etc.)
6. **subject_results** - Individual subject marks and grades

## Setup Instructions

### 1. For Supabase (Recommended)

1. Create a new Supabase project at https://supabase.com
2. Go to the SQL Editor in your Supabase dashboard
3. Run the SQL files in this order:

```sql
-- 1. First, run the main schema
-- Copy and paste contents of student_results_schema.sql

-- 2. Then run Supabase-specific setup
-- Copy and paste contents of supabase_setup.sql
```

### 2. For PostgreSQL (Local Setup)

If you're using a local PostgreSQL database:

```bash
# Connect to your PostgreSQL database
psql -U your_username -d your_database

# Run the schema file
\i /path/to/student_results_schema.sql
```

## File Descriptions

### SQL Files

- **`student_results_schema.sql`** - Complete database schema with tables, indexes, functions, and sample data
- **`supabase_setup.sql`** - Supabase-specific configurations (RLS policies, functions)
- **`useful_queries.sql`** - Collection of useful SQL queries for common operations

### TypeScript Files

- **`database.ts`** - TypeScript functions for database operations (to be placed in `/lib/database.ts`)

## Key Features

### Automatic Calculations
- **Grade Calculation**: Automatically calculates grades based on marks (A+, A, B+, B, C, F)
- **GPA Calculation**: Automatically calculates GPA when subject results are added/updated
- **Grade Points**: Automatically assigns grade points (A+ = 10, A = 9, etc.)

### Data Integrity
- **Unique Constraints**: Prevents duplicate results for same student/semester
- **Foreign Key Constraints**: Ensures data consistency
- **Check Constraints**: Validates marks are between 0-100
- **Triggers**: Automatically updates calculated fields

### Performance Optimization
- **Indexes**: Optimized indexes for fast queries
- **Views**: Pre-built views for common data retrieval patterns
- **Functions**: Stored procedures for complex operations

## Using the Database in Your Next.js App

### 1. Install Dependencies

```bash
npm install @supabase/supabase-js
```

### 2. Configure Supabase

Update your `/lib/supabase.ts` file with your Supabase credentials:

```typescript
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'your-supabase-url'
const supabaseKey = 'your-supabase-anon-key'

export const supabase = createClient(supabaseUrl, supabaseKey)
```

### 3. Import Database Functions

```typescript
import { getAllStudentsWithResults, addStudentResult } from '@/lib/database'

// Get all students
const { data: students, error } = await getAllStudentsWithResults()

// Add new result
const result = await addStudentResult({
  student_id: 1,
  semester_id: 6,
  academic_year: '2024-25',
  subjects: [
    { subject_code: 'CS301', subject_name: 'Data Structures', marks_obtained: 85 }
  ]
})
```

## Common Operations

### Adding a New Student Result

```typescript
const newResult = {
  student_id: 1,
  semester_id: 6,
  academic_year: '2024-25',
  subjects: [
    { subject_code: 'CS301', subject_name: 'Data Structures', marks_obtained: 87 },
    { subject_code: 'CS302', subject_name: 'Operating Systems', marks_obtained: 92 }
  ]
}

const { data, error } = await addStudentResult(newResult)
```

### Getting Student Results for Certificate

```typescript
const { data, error } = await getResultForCertificate(studentId, semesterId)
```

### Searching Students

```typescript
const { data, error } = await searchStudents('CS2021001')
```

## Sample Data

The schema includes sample data for:
- 6 academic branches
- 8 semesters
- 5 sample students
- Multiple subjects
- Complete result records

## Security

### Row Level Security (RLS)
- All tables have RLS enabled
- Policies ensure only authenticated users can access data
- You can customize policies based on your authentication requirements

### Authentication
The current setup assumes:
- Teachers/admins are authenticated users
- Students may have read-only access (you can modify policies)

## Customization

### Adding New Branches
```sql
INSERT INTO branches (branch_code, branch_name) VALUES ('AI', 'Artificial Intelligence');
```

### Adding New Subjects
```sql
INSERT INTO subjects (subject_code, subject_name, credits, branch_id, semester_id) 
VALUES ('AI301', 'Machine Learning', 4, branch_id, semester_id);
```

### Modifying Grade Scale
Update the `get_grade_from_marks()` function to change grade boundaries.

## Backup and Maintenance

### Regular Backups
```bash
# For Supabase, use their backup features
# For PostgreSQL:
pg_dump your_database > backup.sql
```

### Performance Monitoring
- Monitor query performance
- Check index usage
- Optimize slow queries

## Troubleshooting

### Common Issues

1. **Permission Denied**: Check RLS policies and user authentication
2. **Unique Constraint Violation**: Student result already exists for that semester
3. **Foreign Key Violation**: Referenced record doesn't exist

### Debug Queries

```sql
-- Check if student exists
SELECT * FROM students WHERE roll_number = 'CS2021001';

-- Check existing results
SELECT * FROM student_results WHERE student_id = 1;

-- Verify GPA calculations
SELECT *, calculate_gpa(id) FROM student_results WHERE id = 1;
```

## Support

For issues or questions:
1. Check the `useful_queries.sql` file for common operations
2. Review the TypeScript functions in `database.ts`
3. Consult Supabase documentation for platform-specific issues