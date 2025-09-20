-- Student Results Management System Database Schema
-- Created for storing student academic results with subjects and grades
-- Uses unique table names to avoid conflicts with existing tables

-- Drop existing results tables if they exist (safe approach)
DROP TABLE IF EXISTS results_subject_marks CASCADE;
DROP TABLE IF EXISTS results_subjects CASCADE;
DROP TABLE IF EXISTS results_student_records CASCADE;
DROP TABLE IF EXISTS results_students CASCADE;
DROP TABLE IF EXISTS results_branches CASCADE;
DROP TABLE IF EXISTS results_semesters CASCADE;

-- Create Results Branches table
CREATE TABLE results_branches (
    id SERIAL PRIMARY KEY,
    branch_code VARCHAR(10) UNIQUE NOT NULL,
    branch_name VARCHAR(100) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create Results Semesters table
CREATE TABLE results_semesters (
    id SERIAL PRIMARY KEY,
    semester_number INTEGER NOT NULL,
    semester_name VARCHAR(20) NOT NULL,
    academic_year VARCHAR(10),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create Results Students table
CREATE TABLE results_students (
    id SERIAL PRIMARY KEY,
    roll_number VARCHAR(20) UNIQUE NOT NULL,
    student_name VARCHAR(100) NOT NULL,
    email VARCHAR(100),
    phone VARCHAR(15),
    branch_id INTEGER REFERENCES results_branches(id),
    admission_year INTEGER,
    current_semester INTEGER,
    status VARCHAR(20) DEFAULT 'ACTIVE', -- ACTIVE, GRADUATED, SUSPENDED
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create Results Subjects table
CREATE TABLE results_subjects (
    id SERIAL PRIMARY KEY,
    subject_code VARCHAR(10) UNIQUE NOT NULL,
    subject_name VARCHAR(100) NOT NULL,
    credits INTEGER DEFAULT 3,
    branch_id INTEGER REFERENCES results_branches(id),
    semester_id INTEGER REFERENCES results_semesters(id),
    subject_type VARCHAR(20) DEFAULT 'THEORY', -- THEORY, PRACTICAL, PROJECT
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create Results Student Records table (main results record)
CREATE TABLE results_student_records (
    id SERIAL PRIMARY KEY,
    student_id INTEGER REFERENCES results_students(id),
    semester_id INTEGER REFERENCES results_semesters(id),
    academic_year VARCHAR(10) NOT NULL,
    total_marks INTEGER,
    total_credits INTEGER,
    gpa DECIMAL(4,2),
    cgpa DECIMAL(4,2),
    result_status VARCHAR(20) DEFAULT 'PASS', -- PASS, FAIL, PENDING
    declaration_date DATE,
    created_by INTEGER, -- admin/teacher who created the result
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(student_id, semester_id, academic_year)
);

-- Create Results Subject Marks table (individual subject marks)
CREATE TABLE results_subject_marks (
    id SERIAL PRIMARY KEY,
    student_record_id INTEGER REFERENCES results_student_records(id) ON DELETE CASCADE,
    subject_id INTEGER REFERENCES results_subjects(id),
    marks_obtained INTEGER NOT NULL CHECK (marks_obtained >= 0 AND marks_obtained <= 100),
    max_marks INTEGER DEFAULT 100,
    grade VARCHAR(3),
    grade_points DECIMAL(4,2),
    is_pass BOOLEAN DEFAULT TRUE,
    remarks TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Insert sample data for results branches
INSERT INTO results_branches (branch_code, branch_name) VALUES
('CS', 'Computer Science'),
('EC', 'Electronics and Communication'),
('ME', 'Mechanical Engineering'),
('CE', 'Civil Engineering'),
('EE', 'Electrical Engineering'),
('IT', 'Information Technology');

-- Insert sample data for results semesters
INSERT INTO results_semesters (semester_number, semester_name, academic_year) VALUES
(1, '1st', '2024-25'),
(2, '2nd', '2024-25'),
(3, '3rd', '2024-25'),
(4, '4th', '2024-25'),
(5, '5th', '2024-25'),
(6, '6th', '2024-25'),
(7, '7th', '2024-25'),
(8, '8th', '2024-25');

-- Insert sample subjects for Computer Science
INSERT INTO results_subjects (subject_code, subject_name, credits, branch_id, semester_id) VALUES
-- 6th Semester CS subjects
('CS301', 'Data Structures and Algorithms', 4, 1, 6),
('CS302', 'Operating Systems', 3, 1, 6),
('CS303', 'Database Management Systems', 3, 1, 6),
('CS304', 'Computer Networks', 3, 1, 6),
('CS305', 'Software Engineering', 3, 1, 6),
('CS306', 'Web Technologies', 3, 1, 6),

-- 4th Semester Electronics subjects
('EC201', 'Digital Electronics', 3, 2, 4),
('EC202', 'Signals and Systems', 4, 2, 4),
('EC203', 'Circuit Analysis', 3, 2, 4),
('EC204', 'Microprocessors and Microcontrollers', 4, 2, 4),
('EC205', 'Communication Systems', 3, 2, 4);

-- Database is ready for use - no sample students included
-- Students will be added through the web interface

-- Create indexes for better performance
CREATE INDEX idx_results_students_roll_number ON results_students(roll_number);
CREATE INDEX idx_results_students_branch ON results_students(branch_id);
CREATE INDEX idx_results_student_records_student ON results_student_records(student_id);
CREATE INDEX idx_results_student_records_semester ON results_student_records(semester_id);
CREATE INDEX idx_results_subject_marks_student_record ON results_subject_marks(student_record_id);
CREATE INDEX idx_results_subjects_branch_semester ON results_subjects(branch_id, semester_id);

-- Create a view for easy result retrieval
CREATE VIEW results_student_summary AS
SELECT 
    s.roll_number,
    s.student_name,
    b.branch_name,
    sem.semester_name,
    sr.academic_year,
    sr.gpa,
    sr.cgpa,
    sr.result_status,
    sr.declaration_date,
    sr.total_credits
FROM results_student_records sr
JOIN results_students s ON sr.student_id = s.id
JOIN results_branches b ON s.branch_id = b.id
JOIN results_semesters sem ON sr.semester_id = sem.id
ORDER BY s.roll_number, sem.semester_number;

-- Create a view for detailed subject-wise results
CREATE VIEW results_detailed_student_results AS
SELECT 
    s.roll_number,
    s.student_name,
    b.branch_name,
    sem.semester_name,
    sr.academic_year,
    sub.subject_code,
    sub.subject_name,
    sub.credits,
    subr.marks_obtained,
    subr.max_marks,
    subr.grade,
    subr.grade_points,
    sr.gpa,
    sr.result_status
FROM results_student_records sr
JOIN results_students s ON sr.student_id = s.id
JOIN results_branches b ON s.branch_id = b.id
JOIN results_semesters sem ON sr.semester_id = sem.id
JOIN results_subject_marks subr ON sr.id = subr.student_record_id
JOIN results_subjects sub ON subr.subject_id = sub.id
ORDER BY s.roll_number, sub.subject_code;

-- Function to calculate GPA based on grade points
CREATE OR REPLACE FUNCTION results_calculate_gpa(student_record_id_param INTEGER)
RETURNS DECIMAL(4,2) AS $$
DECLARE
    gpa_value DECIMAL(4,2);
BEGIN
    SELECT ROUND(AVG(grade_points), 2)
    INTO gpa_value
    FROM results_subject_marks
    WHERE student_record_id = student_record_id_param;
    
    RETURN COALESCE(gpa_value, 0.00);
END;
$$ LANGUAGE plpgsql;

-- Function to determine grade from marks
CREATE OR REPLACE FUNCTION results_get_grade_from_marks(marks INTEGER)
RETURNS VARCHAR(3) AS $$
BEGIN
    CASE 
        WHEN marks >= 90 THEN RETURN 'A+';
        WHEN marks >= 80 THEN RETURN 'A';
        WHEN marks >= 70 THEN RETURN 'B+';
        WHEN marks >= 60 THEN RETURN 'B';
        WHEN marks >= 50 THEN RETURN 'C';
        ELSE RETURN 'F';
    END CASE;
END;
$$ LANGUAGE plpgsql;

-- Function to get grade points from grade
CREATE OR REPLACE FUNCTION results_get_grade_points(grade VARCHAR(3))
RETURNS DECIMAL(4,2) AS $$
BEGIN
    CASE grade
        WHEN 'A+' THEN RETURN 10.00;
        WHEN 'A' THEN RETURN 9.00;
        WHEN 'B+' THEN RETURN 8.00;
        WHEN 'B' THEN RETURN 7.00;
        WHEN 'C' THEN RETURN 6.00;
        WHEN 'D' THEN RETURN 5.00;
        ELSE RETURN 0.00;
    END CASE;
END;
$$ LANGUAGE plpgsql;

-- Trigger to automatically calculate grade and grade points when marks are inserted/updated
CREATE OR REPLACE FUNCTION results_update_grade_and_points()
RETURNS TRIGGER AS $$
BEGIN
    NEW.grade := results_get_grade_from_marks(NEW.marks_obtained);
    NEW.grade_points := results_get_grade_points(NEW.grade);
    NEW.is_pass := CASE WHEN NEW.marks_obtained >= 40 THEN TRUE ELSE FALSE END;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER results_trigger_update_grade_and_points
    BEFORE INSERT OR UPDATE ON results_subject_marks
    FOR EACH ROW
    EXECUTE FUNCTION results_update_grade_and_points();

-- Trigger to automatically update GPA when subject marks change
CREATE OR REPLACE FUNCTION results_update_student_gpa()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE results_student_records 
    SET gpa = results_calculate_gpa(NEW.student_record_id),
        updated_at = CURRENT_TIMESTAMP
    WHERE id = NEW.student_record_id;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER results_trigger_update_student_gpa
    AFTER INSERT OR UPDATE OR DELETE ON results_subject_marks
    FOR EACH ROW
    EXECUTE FUNCTION results_update_student_gpa();