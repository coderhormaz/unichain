-- Supabase Setup for Student Results Management System
-- Run these commands in your Supabase SQL Editor

-- First, run the main schema file (student_results_schema.sql)
-- Then run these additional Supabase-specific configurations

-- Enable Row Level Security (RLS) on all tables
ALTER TABLE branches ENABLE ROW LEVEL SECURITY;
ALTER TABLE semesters ENABLE ROW LEVEL SECURITY;
ALTER TABLE students ENABLE ROW LEVEL SECURITY;
ALTER TABLE subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE student_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE subject_results ENABLE ROW LEVEL SECURITY;

-- Create policies for authenticated users (teachers/admins)
-- You can modify these based on your authentication requirements

-- Branches policies
CREATE POLICY "Allow read access to branches" ON branches
    FOR SELECT USING (true);

CREATE POLICY "Allow insert access to branches for authenticated users" ON branches
    FOR INSERT WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Allow update access to branches for authenticated users" ON branches
    FOR UPDATE USING (auth.role() = 'authenticated');

-- Semesters policies
CREATE POLICY "Allow read access to semesters" ON semesters
    FOR SELECT USING (true);

CREATE POLICY "Allow insert access to semesters for authenticated users" ON semesters
    FOR INSERT WITH CHECK (auth.role() = 'authenticated');

-- Students policies
CREATE POLICY "Allow read access to students for authenticated users" ON students
    FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Allow insert access to students for authenticated users" ON students
    FOR INSERT WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Allow update access to students for authenticated users" ON students
    FOR UPDATE USING (auth.role() = 'authenticated');

CREATE POLICY "Allow delete access to students for authenticated users" ON students
    FOR DELETE USING (auth.role() = 'authenticated');

-- Subjects policies
CREATE POLICY "Allow read access to subjects for authenticated users" ON subjects
    FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Allow insert access to subjects for authenticated users" ON subjects
    FOR INSERT WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Allow update access to subjects for authenticated users" ON subjects
    FOR UPDATE USING (auth.role() = 'authenticated');

-- Student results policies
CREATE POLICY "Allow read access to student_results for authenticated users" ON student_results
    FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Allow insert access to student_results for authenticated users" ON student_results
    FOR INSERT WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Allow update access to student_results for authenticated users" ON student_results
    FOR UPDATE USING (auth.role() = 'authenticated');

CREATE POLICY "Allow delete access to student_results for authenticated users" ON student_results
    FOR DELETE USING (auth.role() = 'authenticated');

-- Subject results policies
CREATE POLICY "Allow read access to subject_results for authenticated users" ON subject_results
    FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Allow insert access to subject_results for authenticated users" ON subject_results
    FOR INSERT WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Allow update access to subject_results for authenticated users" ON subject_results
    FOR UPDATE USING (auth.role() = 'authenticated');

CREATE POLICY "Allow delete access to subject_results for authenticated users" ON subject_results
    FOR DELETE USING (auth.role() = 'authenticated');

-- Create a stored procedure for getting complete student result data for certificates
CREATE OR REPLACE FUNCTION get_student_result_for_certificate(
    student_id_param INTEGER,
    semester_id_param INTEGER
)
RETURNS TABLE (
    roll_number VARCHAR,
    student_name VARCHAR,
    branch_name VARCHAR,
    semester_name VARCHAR,
    academic_year VARCHAR,
    gpa DECIMAL,
    declaration_date DATE,
    subjects JSON
) AS $$
BEGIN
    RETURN QUERY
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
                'code', sub.subject_code,
                'name', sub.subject_name,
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
    WHERE s.id = student_id_param AND sr.semester_id = semester_id_param
    GROUP BY s.roll_number, s.student_name, b.branch_name, sem.semester_name, sr.academic_year, sr.gpa, sr.declaration_date;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create a stored procedure for class statistics
CREATE OR REPLACE FUNCTION get_class_statistics()
RETURNS TABLE (
    branch_name VARCHAR,
    semester_name VARCHAR,
    total_students BIGINT,
    average_gpa DECIMAL,
    outstanding_count BIGINT,
    excellent_count BIGINT,
    good_count BIGINT,
    satisfactory_count BIGINT
) AS $$
BEGIN
    RETURN QUERY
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
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create a function to add student with result in one transaction
CREATE OR REPLACE FUNCTION add_student_with_result(
    p_roll_number VARCHAR,
    p_student_name VARCHAR,
    p_email VARCHAR,
    p_branch_id INTEGER,
    p_semester_id INTEGER,
    p_academic_year VARCHAR,
    p_subjects JSON
)
RETURNS JSON AS $$
DECLARE
    v_student_id INTEGER;
    v_result_id INTEGER;
    v_subject JSON;
    v_subject_id INTEGER;
    v_result JSON;
BEGIN
    -- Insert student
    INSERT INTO students (roll_number, student_name, email, branch_id, current_semester)
    VALUES (p_roll_number, p_student_name, p_email, p_branch_id, (SELECT semester_number FROM semesters WHERE id = p_semester_id))
    RETURNING id INTO v_student_id;
    
    -- Insert student result
    INSERT INTO student_results (student_id, semester_id, academic_year, result_status, declaration_date)
    VALUES (v_student_id, p_semester_id, p_academic_year, 'PASS', CURRENT_DATE)
    RETURNING id INTO v_result_id;
    
    -- Insert subjects and subject results
    FOR v_subject IN SELECT * FROM json_array_elements(p_subjects)
    LOOP
        -- Insert or get subject
        INSERT INTO subjects (subject_code, subject_name, credits, branch_id, semester_id)
        VALUES (
            v_subject->>'code',
            v_subject->>'name',
            3,
            p_branch_id,
            p_semester_id
        )
        ON CONFLICT (subject_code) DO UPDATE SET
            subject_name = EXCLUDED.subject_name
        RETURNING id INTO v_subject_id;
        
        -- Insert subject result
        INSERT INTO subject_results (student_result_id, subject_id, marks_obtained)
        VALUES (v_result_id, v_subject_id, (v_subject->>'marks')::INTEGER);
    END LOOP;
    
    -- Return success result
    SELECT json_build_object(
        'success', true,
        'student_id', v_student_id,
        'result_id', v_result_id,
        'message', 'Student and results added successfully'
    ) INTO v_result;
    
    RETURN v_result;
    
EXCEPTION WHEN OTHERS THEN
    -- Return error result
    SELECT json_build_object(
        'success', false,
        'error', SQLERRM,
        'message', 'Failed to add student and results'
    ) INTO v_result;
    
    RETURN v_result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant necessary permissions
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO authenticated;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO authenticated;

-- Create indexes for better performance on Supabase
CREATE INDEX IF NOT EXISTS idx_students_roll_number ON students(roll_number);
CREATE INDEX IF NOT EXISTS idx_students_branch ON students(branch_id);
CREATE INDEX IF NOT EXISTS idx_student_results_student ON student_results(student_id);
CREATE INDEX IF NOT EXISTS idx_student_results_semester ON student_results(semester_id);
CREATE INDEX IF NOT EXISTS idx_subject_results_student_result ON subject_results(student_result_id);
CREATE INDEX IF NOT EXISTS idx_subjects_branch_semester ON subjects(branch_id, semester_id);

-- Enable realtime for real-time updates (optional)
-- You can enable this if you want real-time updates in your app
-- ALTER publication supabase_realtime ADD TABLE students;
-- ALTER publication supabase_realtime ADD TABLE student_results;
-- ALTER publication supabase_realtime ADD TABLE subject_results;