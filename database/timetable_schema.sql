-- Timetable Management System Database Schema
-- This schema creates all necessary tables for the timetable generator

-- ============================================================
-- 1. DEPARTMENTS TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS departments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    code VARCHAR(10) NOT NULL UNIQUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================
-- 2. CLASSES TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS classes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(100) NOT NULL,
    department_id UUID NOT NULL REFERENCES departments(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================
-- 3. DIVISIONS TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS divisions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(10) NOT NULL,
    class_id UUID NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================
-- 4. BATCHES TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS batches (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(50) NOT NULL,
    division_id UUID NOT NULL REFERENCES divisions(id) ON DELETE CASCADE,
    student_count INTEGER NOT NULL DEFAULT 30,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================
-- 5. FACULTIES TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS faculties (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    department VARCHAR(10) NOT NULL,
    max_classes_per_day INTEGER NOT NULL DEFAULT 6,
    avg_leaves_per_month INTEGER NOT NULL DEFAULT 2,
    unavailable_slots JSONB DEFAULT '[]'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================
-- 6. SUBJECTS TABLE (for timetable)
-- ============================================================
CREATE TABLE IF NOT EXISTS timetable_subjects (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    code VARCHAR(20) NOT NULL UNIQUE,
    classes_per_week INTEGER NOT NULL DEFAULT 4,
    max_per_day INTEGER NOT NULL DEFAULT 2,
    duration INTEGER NOT NULL DEFAULT 60,
    requires_lab BOOLEAN DEFAULT false,
    faculty_id UUID NOT NULL REFERENCES faculties(id) ON DELETE CASCADE,
    class_ids JSONB DEFAULT '[]'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================
-- 7. CLASSROOMS TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS classrooms (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(100) NOT NULL UNIQUE,
    capacity INTEGER NOT NULL DEFAULT 60,
    type VARCHAR(20) NOT NULL CHECK (type IN ('regular', 'lab', 'auditorium', 'seminar')),
    equipment JSONB DEFAULT '[]'::jsonb,
    unavailable_slots JSONB DEFAULT '[]'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================
-- 8. CONSTRAINTS TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS timetable_constraints (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    type VARCHAR(50) NOT NULL,
    description TEXT NOT NULL,
    parameters JSONB DEFAULT '{}'::jsonb,
    priority VARCHAR(10) NOT NULL CHECK (priority IN ('high', 'medium', 'low')),
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================
-- 9. SPECIAL SLOTS TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS special_slots (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(100) NOT NULL,
    type VARCHAR(20) NOT NULL CHECK (type IN ('guest_lecture', 'ncc', 'sports', 'assembly', 'break', 'lunch')),
    time_slot JSONB NOT NULL,
    affected_classes JSONB DEFAULT '[]'::jsonb,
    is_fixed BOOLEAN DEFAULT true,
    faculty_required UUID REFERENCES faculties(id) ON DELETE SET NULL,
    classroom_required UUID REFERENCES classrooms(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================
-- 10. TIMETABLES TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS timetables (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    department_id UUID NOT NULL REFERENCES departments(id) ON DELETE CASCADE,
    semester VARCHAR(50) NOT NULL,
    academic_year VARCHAR(20) NOT NULL,
    is_approved BOOLEAN DEFAULT false,
    is_locked BOOLEAN DEFAULT false,
    optimization_score DECIMAL(5,2) DEFAULT 0.00,
    conflicts JSONB DEFAULT '[]'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    approved_at TIMESTAMP WITH TIME ZONE,
    approved_by UUID
);

-- ============================================================
-- 11. TIMETABLE ENTRIES TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS timetable_entries (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    timetable_id UUID NOT NULL REFERENCES timetables(id) ON DELETE CASCADE,
    time_slot JSONB NOT NULL,
    subject_id UUID REFERENCES timetable_subjects(id) ON DELETE SET NULL,
    faculty_id UUID REFERENCES faculties(id) ON DELETE SET NULL,
    classroom_id UUID REFERENCES classrooms(id) ON DELETE SET NULL,
    class_id UUID REFERENCES classes(id) ON DELETE CASCADE,
    division_id UUID REFERENCES divisions(id) ON DELETE SET NULL,
    batch_id UUID REFERENCES batches(id) ON DELETE SET NULL,
    is_special_slot BOOLEAN DEFAULT false,
    special_slot_id UUID REFERENCES special_slots(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================
-- 12. TIMETABLE GENERATIONS TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS timetable_generations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    department_id UUID NOT NULL REFERENCES departments(id) ON DELETE CASCADE,
    semester VARCHAR(50) NOT NULL,
    academic_year VARCHAR(20) NOT NULL,
    status VARCHAR(20) NOT NULL CHECK (status IN ('pending', 'generating', 'completed', 'failed')),
    progress INTEGER DEFAULT 0,
    selected_option_id UUID REFERENCES timetables(id) ON DELETE SET NULL,
    constraints JSONB DEFAULT '[]'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    completed_at TIMESTAMP WITH TIME ZONE,
    error_message TEXT
);

-- ============================================================
-- INDEXES FOR PERFORMANCE
-- ============================================================
CREATE INDEX idx_classes_department ON classes(department_id);
CREATE INDEX idx_divisions_class ON divisions(class_id);
CREATE INDEX idx_batches_division ON batches(division_id);
CREATE INDEX idx_faculties_department ON faculties(department);
CREATE INDEX idx_subjects_faculty ON timetable_subjects(faculty_id);
CREATE INDEX idx_timetable_entries_timetable ON timetable_entries(timetable_id);
CREATE INDEX idx_timetable_entries_subject ON timetable_entries(subject_id);
CREATE INDEX idx_timetable_entries_faculty ON timetable_entries(faculty_id);
CREATE INDEX idx_timetable_entries_classroom ON timetable_entries(classroom_id);
CREATE INDEX idx_timetables_department ON timetables(department_id);
CREATE INDEX idx_timetable_generations_department ON timetable_generations(department_id);

-- ============================================================
-- TRIGGER TO UPDATE updated_at TIMESTAMP
-- ============================================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_departments_updated_at BEFORE UPDATE ON departments
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_classes_updated_at BEFORE UPDATE ON classes
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_divisions_updated_at BEFORE UPDATE ON divisions
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_batches_updated_at BEFORE UPDATE ON batches
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_faculties_updated_at BEFORE UPDATE ON faculties
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_timetable_subjects_updated_at BEFORE UPDATE ON timetable_subjects
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_classrooms_updated_at BEFORE UPDATE ON classrooms
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_constraints_updated_at BEFORE UPDATE ON timetable_constraints
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_special_slots_updated_at BEFORE UPDATE ON special_slots
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_timetables_updated_at BEFORE UPDATE ON timetables
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================================
-- INSERT DEFAULT CONSTRAINTS
-- ============================================================
INSERT INTO timetable_constraints (type, description, parameters, priority, is_active) VALUES
('no_faculty_double_booking', 'Faculty cannot be assigned to multiple classes at the same time', '{}', 'high', true),
('no_classroom_overlap', 'A classroom can only have one class at a time', '{}', 'high', true),
('max_classes_per_day', 'Enforce maximum classes per day for faculty and students', '{"faculty": 6, "students": 8}', 'high', true),
('lunch_break', 'Ensure lunch break between 12:00 and 14:00', '{"start": "12:00", "end": "14:00"}', 'medium', true),
('minimize_gaps', 'Minimize free periods for students', '{}', 'medium', true),
('balance_faculty_load', 'Distribute classes evenly among faculty', '{}', 'medium', true),
('lab_parallel_batches', 'Schedule lab batches in parallel when possible', '{}', 'low', false);

-- ============================================================
-- SAMPLE DATA (Optional - for testing)
-- ============================================================

-- Sample Department
INSERT INTO departments (name, code) VALUES
('Computer Science & Engineering', 'CSE'),
('Electronics & Communication', 'ECE'),
('Mechanical Engineering', 'ME');

-- Sample Classes
INSERT INTO classes (name, department_id) 
SELECT 'First Year', id FROM departments WHERE code = 'CSE';

INSERT INTO classes (name, department_id) 
SELECT 'Second Year', id FROM departments WHERE code = 'CSE';

-- Sample Divisions
INSERT INTO divisions (name, class_id)
SELECT 'A', id FROM classes WHERE name = 'First Year' LIMIT 1;

INSERT INTO divisions (name, class_id)
SELECT 'B', id FROM classes WHERE name = 'First Year' LIMIT 1;

-- Sample Batches
INSERT INTO batches (name, division_id, student_count)
SELECT 'Batch 1', id, 30 FROM divisions WHERE name = 'A' LIMIT 1;

INSERT INTO batches (name, division_id, student_count)
SELECT 'Batch 2', id, 30 FROM divisions WHERE name = 'A' LIMIT 1;

-- Sample Faculties
INSERT INTO faculties (name, email, department, max_classes_per_day, avg_leaves_per_month) VALUES
('Dr. John Smith', 'john.smith@university.edu', 'CSE', 6, 2),
('Prof. Jane Doe', 'jane.doe@university.edu', 'CSE', 6, 1),
('Dr. Robert Brown', 'robert.brown@university.edu', 'CSE', 5, 2),
('Prof. Emily White', 'emily.white@university.edu', 'ECE', 6, 2);

-- Sample Subjects
INSERT INTO timetable_subjects (name, code, classes_per_week, max_per_day, duration, requires_lab, faculty_id, class_ids)
SELECT 
    'Data Structures', 
    'CS201', 
    4, 
    2, 
    60, 
    false, 
    f.id,
    jsonb_build_array(c.id)
FROM faculties f, classes c
WHERE f.email = 'john.smith@university.edu' 
AND c.name = 'First Year'
LIMIT 1;

INSERT INTO timetable_subjects (name, code, classes_per_week, max_per_day, duration, requires_lab, faculty_id, class_ids)
SELECT 
    'Database Systems', 
    'CS202', 
    4, 
    2, 
    60, 
    true, 
    f.id,
    jsonb_build_array(c.id)
FROM faculties f, classes c
WHERE f.email = 'jane.doe@university.edu' 
AND c.name = 'First Year'
LIMIT 1;

INSERT INTO timetable_subjects (name, code, classes_per_week, max_per_day, duration, requires_lab, faculty_id, class_ids)
SELECT 
    'Operating Systems', 
    'CS203', 
    4, 
    2, 
    60, 
    false, 
    f.id,
    jsonb_build_array(c.id)
FROM faculties f, classes c
WHERE f.email = 'robert.brown@university.edu' 
AND c.name = 'First Year'
LIMIT 1;

-- Sample Classrooms
INSERT INTO classrooms (name, capacity, type, equipment) VALUES
('Room A101', 60, 'regular', '["Projector", "Whiteboard", "Air Conditioning"]'),
('Room A102', 60, 'regular', '["Projector", "Whiteboard", "Air Conditioning"]'),
('Room A103', 60, 'regular', '["Projector", "Whiteboard"]'),
('Lab L201', 30, 'lab', '["Computers", "Projector", "Air Conditioning", "Lab Equipment"]'),
('Lab L202', 30, 'lab', '["Computers", "Projector", "Air Conditioning", "Lab Equipment"]'),
('Auditorium', 200, 'auditorium', '["Projector", "Audio System", "Air Conditioning", "Stage"]');

-- Sample Special Slots
INSERT INTO special_slots (name, type, time_slot, affected_classes, is_fixed)
SELECT 
    'Lunch Break',
    'lunch',
    '{"day": "monday", "startTime": "12:00", "endTime": "13:00", "period": 5}'::jsonb,
    jsonb_build_array(id),
    true
FROM classes WHERE name = 'First Year' LIMIT 1;
