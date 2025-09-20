-- Student Results Management System - Useful SQL Queries
-- These queries can be used in your Next.js application with Supabase

-- 1. Get all students with their current semester results
SELECT 
    s.id,
    s.roll_number,
    s.student_name,
    b.branch_name,
    sem.semester_name,
    sr.gpa,
    sr.result_status,
    sr.declaration_date
FROM students s
LEFT JOIN student_results sr ON s.id = sr.student_id
LEFT JOIN branches b ON s.branch_id = b.id
LEFT JOIN semesters sem ON sr.semester_id = sem.id
ORDER BY s.roll_number;

-- 2. Get detailed results for a specific student
SELECT 
    s.roll_number,
    s.student_name,
    b.branch_name,
    sem.semester_name,
    sub.subject_code,
    sub.subject_name,
    subr.marks_obtained,
    subr.grade,
    subr.grade_points
FROM students s
JOIN student_results sr ON s.id = sr.student_id
JOIN branches b ON s.branch_id = b.id
JOIN semesters sem ON sr.semester_id = sem.id
JOIN subject_results subr ON sr.id = subr.student_result_id
JOIN subjects sub ON subr.subject_id = sub.id
WHERE s.roll_number = 'CS2021001'  -- Replace with actual roll number
ORDER BY sub.subject_code;

-- 3. Insert new student
INSERT INTO students (roll_number, student_name, email, branch_id, admission_year, current_semester)
VALUES ($1, $2, $3, $4, $5, $6);

-- 4. Insert new student result (main record)
INSERT INTO student_results (student_id, semester_id, academic_year, total_credits, result_status, declaration_date, created_by)
VALUES ($1, $2, $3, $4, 'PASS', CURRENT_DATE, $5)
RETURNING id;

-- 5. Insert subject results for a student
INSERT INTO subject_results (student_result_id, subject_id, marks_obtained)
VALUES ($1, $2, $3);

-- 6. Get or create subject (for dynamic subject addition)
INSERT INTO subjects (subject_code, subject_name, credits, branch_id, semester_id)
VALUES ($1, $2, 3, $3, $4)
ON CONFLICT (subject_code) DO UPDATE SET
    subject_name = EXCLUDED.subject_name
RETURNING id;

-- 7. Get all branches for dropdown
SELECT id, branch_code, branch_name FROM branches ORDER BY branch_name;

-- 8. Get all semesters for dropdown
SELECT id, semester_number, semester_name FROM semesters ORDER BY semester_number;

-- 9. Get subjects for a specific branch and semester
SELECT id, subject_code, subject_name, credits 
FROM subjects 
WHERE branch_id = $1 AND semester_id = $2
ORDER BY subject_code;

-- 10. Get student results summary for table display
SELECT 
    s.id,
    s.roll_number,
    s.student_name,
    b.branch_name,
    sem.semester_name,
    sr.gpa,
    sr.result_status,
    CASE 
        WHEN sr.gpa >= 9.0 THEN 'Outstanding'
        WHEN sr.gpa >= 8.0 THEN 'Excellent'
        WHEN sr.gpa >= 7.0 THEN 'Good'
        ELSE 'Satisfactory'
    END as performance_level
FROM students s
JOIN student_results sr ON s.id = sr.student_id
JOIN branches b ON s.branch_id = b.id
JOIN semesters sem ON sr.semester_id = sem.id
ORDER BY s.roll_number;

-- 11. Get complete result data for certificate generation
SELECT 
    s.roll_number,
    s.student_name,
    b.branch_name,
    sem.semester_name,
    sr.academic_year,
    sr.gpa,
    sr.declaration_date,
    json_agg(
        json_build_object(
            'subject_code', sub.subject_code,
            'subject_name', sub.subject_name,
            'marks', subr.marks_obtained,
            'grade', subr.grade
        ) ORDER BY sub.subject_code
    ) as subjects
FROM students s
JOIN student_results sr ON s.id = sr.student_id
JOIN branches b ON s.branch_id = b.id
JOIN semesters sem ON sr.semester_id = sem.id
JOIN subject_results subr ON sr.id = subr.student_result_id
JOIN subjects sub ON subr.subject_id = sub.id
WHERE s.id = $1  -- Replace with student ID
GROUP BY s.roll_number, s.student_name, b.branch_name, sem.semester_name, sr.academic_year, sr.gpa, sr.declaration_date;

-- 12. Calculate class statistics
SELECT 
    b.branch_name,
    sem.semester_name,
    COUNT(*) as total_students,
    ROUND(AVG(sr.gpa), 2) as average_gpa,
    COUNT(CASE WHEN sr.gpa >= 9.0 THEN 1 END) as outstanding_count,
    COUNT(CASE WHEN sr.gpa >= 8.0 AND sr.gpa < 9.0 THEN 1 END) as excellent_count,
    COUNT(CASE WHEN sr.gpa >= 7.0 AND sr.gpa < 8.0 THEN 1 END) as good_count,
    COUNT(CASE WHEN sr.gpa < 7.0 THEN 1 END) as satisfactory_count
FROM student_results sr
JOIN students s ON sr.student_id = s.id
JOIN branches b ON s.branch_id = b.id
JOIN semesters sem ON sr.semester_id = sem.id
GROUP BY b.branch_name, sem.semester_name
ORDER BY b.branch_name, sem.semester_number;

-- 13. Search students by name or roll number
SELECT 
    s.id,
    s.roll_number,
    s.student_name,
    b.branch_name,
    s.current_semester
FROM students s
JOIN branches b ON s.branch_id = b.id
WHERE s.student_name ILIKE '%' || $1 || '%' 
   OR s.roll_number ILIKE '%' || $1 || '%'
ORDER BY s.roll_number;

-- 14. Update student result
UPDATE student_results 
SET gpa = $1, 
    result_status = $2, 
    updated_at = CURRENT_TIMESTAMP
WHERE student_id = $3 AND semester_id = $4;

-- 15. Delete student result (cascades to subject_results)
DELETE FROM student_results 
WHERE student_id = $1 AND semester_id = $2;

-- 16. Get top performers
SELECT 
    s.roll_number,
    s.student_name,
    b.branch_name,
    sr.gpa
FROM student_results sr
JOIN students s ON sr.student_id = s.id
JOIN branches b ON s.branch_id = b.id
ORDER BY sr.gpa DESC
LIMIT 10;

-- 17. Get students who need improvement (GPA < 7.0)
SELECT 
    s.roll_number,
    s.student_name,
    b.branch_name,
    sr.gpa
FROM student_results sr
JOIN students s ON sr.student_id = s.id
JOIN branches b ON s.branch_id = b.id
WHERE sr.gpa < 7.0
ORDER BY sr.gpa ASC;

-- 18. Batch insert for multiple subject results
-- This can be used in a transaction for inserting multiple subjects at once
WITH subject_data AS (
    SELECT * FROM (VALUES 
        ($1, $2, $3),  -- (student_result_id, subject_id, marks)
        ($1, $4, $5),
        ($1, $6, $7)
        -- Add more rows as needed
    ) AS t(student_result_id, subject_id, marks_obtained)
)
INSERT INTO subject_results (student_result_id, subject_id, marks_obtained)
SELECT student_result_id, subject_id, marks_obtained FROM subject_data;

-- 19. Get academic year wise statistics
SELECT 
    sr.academic_year,
    COUNT(*) as total_results,
    ROUND(AVG(sr.gpa), 2) as average_gpa,
    MAX(sr.gpa) as highest_gpa,
    MIN(sr.gpa) as lowest_gpa
FROM student_results sr
GROUP BY sr.academic_year
ORDER BY sr.academic_year DESC;

-- 20. Check if student result already exists (to prevent duplicates)
SELECT COUNT(*) as count
FROM student_results sr
JOIN students s ON sr.student_id = s.id
WHERE s.roll_number = $1 AND sr.semester_id = $2 AND sr.academic_year = $3;