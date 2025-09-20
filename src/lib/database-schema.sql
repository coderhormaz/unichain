-- Timetable Optimization System Database Schema

-- Departments table
CREATE TABLE departments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    code VARCHAR(50) UNIQUE NOT NULL,
    created_at TIMESTAMP WITH TIME Z
    
    ONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Classes table
CREATE TABLE classes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    department_id UUID REFERENCES departments(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Divisions table
CREATE TABLE divisions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    class_id UUID REFERENCES classes(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Batches table
CREATE TABLE batches (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    division_id UUID REFERENCES divisions(id) ON DELETE CASCADE,
    student_count INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Faculties table
CREATE TABLE faculties (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    department VARCHAR(255) NOT NULL,
    max_classes_per_day INTEGER DEFAULT 6,
    avg_leaves_per_month INTEGER DEFAULT 2,
    unavailable_slots JSONB DEFAULT '[]',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Subjects table
CREATE TABLE subjects (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    code VARCHAR(50) NOT NULL,
    classes_per_week INTEGER NOT NULL,
    max_per_day INTEGER DEFAULT 2,
    duration INTEGER DEFAULT 60, -- minutes
    requires_lab BOOLEAN DEFAULT FALSE,
    faculty_id UUID REFERENCES faculties(id) ON DELETE SET NULL,
    class_ids JSONB DEFAULT '[]',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Classrooms table
CREATE TABLE classrooms (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    capacity INTEGER NOT NULL,
    type VARCHAR(50) CHECK (type IN ('regular', 'lab', 'auditorium', 'seminar')),
    equipment JSONB DEFAULT '[]',
    unavailable_slots JSONB DEFAULT '[]',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Time slots table
CREATE TABLE time_slots (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    day VARCHAR(20) CHECK (day IN ('monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday')),
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    period INTEGER NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Constraints table
CREATE TABLE constraints (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    type VARCHAR(100) NOT NULL,
    description TEXT NOT NULL,
    parameters JSONB DEFAULT '{}',
    priority VARCHAR(20) CHECK (priority IN ('high', 'medium', 'low')) DEFAULT 'medium',
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Special slots table
CREATE TABLE special_slots (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    type VARCHAR(50) CHECK (type IN ('guest_lecture', 'ncc', 'sports', 'assembly', 'break', 'lunch')),
    time_slot JSONB NOT NULL,
    affected_classes JSONB DEFAULT '[]',
    is_fixed BOOLEAN DEFAULT FALSE,
    faculty_required UUID REFERENCES faculties(id) ON DELETE SET NULL,
    classroom_required UUID REFERENCES classrooms(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Timetables table
CREATE TABLE timetables (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    department_id UUID REFERENCES departments(id) ON DELETE CASCADE,
    semester VARCHAR(50) NOT NULL,
    academic_year VARCHAR(20) NOT NULL,
    is_approved BOOLEAN DEFAULT FALSE,
    is_locked BOOLEAN DEFAULT FALSE,
    optimization_score DECIMAL(5,2) DEFAULT 0.0,
    conflicts JSONB DEFAULT '[]',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    approved_at TIMESTAMP WITH TIME ZONE,
    approved_by UUID REFERENCES auth.users(id) ON DELETE SET NULL
);

-- Timetable entries table
CREATE TABLE timetable_entries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    timetable_id UUID REFERENCES timetables(id) ON DELETE CASCADE,
    time_slot JSONB NOT NULL,
    subject_id UUID REFERENCES subjects(id) ON DELETE CASCADE,
    faculty_id UUID REFERENCES faculties(id) ON DELETE CASCADE,
    classroom_id UUID REFERENCES classrooms(id) ON DELETE CASCADE,
    class_id UUID REFERENCES classes(id) ON DELETE CASCADE,
    division_id UUID REFERENCES divisions(id) ON DELETE SET NULL,
    batch_id UUID REFERENCES batches(id) ON DELETE SET NULL,
    is_special_slot BOOLEAN DEFAULT FALSE,
    special_slot_id UUID REFERENCES special_slots(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Timetable generations table
CREATE TABLE timetable_generations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    department_id UUID REFERENCES departments(id) ON DELETE CASCADE,
    semester VARCHAR(50) NOT NULL,
    academic_year VARCHAR(20) NOT NULL,
    status VARCHAR(20) CHECK (status IN ('pending', 'generating', 'completed', 'failed')) DEFAULT 'pending',
    progress INTEGER DEFAULT 0,
    selected_option_id UUID REFERENCES timetables(id) ON DELETE SET NULL,
    constraints JSONB DEFAULT '[]',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    completed_at TIMESTAMP WITH TIME ZONE,
    error_message TEXT
);

-- Indexes for better performance
CREATE INDEX idx_classes_department ON classes(department_id);
CREATE INDEX idx_divisions_class ON divisions(class_id);
CREATE INDEX idx_batches_division ON batches(division_id);
CREATE INDEX idx_subjects_faculty ON subjects(faculty_id);
CREATE INDEX idx_timetables_department ON timetables(department_id);
CREATE INDEX idx_timetable_entries_timetable ON timetable_entries(timetable_id);
CREATE INDEX idx_timetable_entries_subject ON timetable_entries(subject_id);
CREATE INDEX idx_timetable_entries_faculty ON timetable_entries(faculty_id);
CREATE INDEX idx_timetable_entries_classroom ON timetable_entries(classroom_id);
CREATE INDEX idx_timetable_generations_department ON timetable_generations(department_id);

-- Row Level Security (RLS) policies
ALTER TABLE departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE classes ENABLE ROW LEVEL SECURITY;
ALTER TABLE divisions ENABLE ROW LEVEL SECURITY;
ALTER TABLE batches ENABLE ROW LEVEL SECURITY;
ALTER TABLE faculties ENABLE ROW LEVEL SECURITY;
ALTER TABLE subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE classrooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE time_slots ENABLE ROW LEVEL SECURITY;
ALTER TABLE constraints ENABLE ROW LEVEL SECURITY;
ALTER TABLE special_slots ENABLE ROW LEVEL SECURITY;
ALTER TABLE timetables ENABLE ROW LEVEL SECURITY;
ALTER TABLE timetable_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE timetable_generations ENABLE ROW LEVEL SECURITY;

-- Basic RLS policies (authenticated users can read/write)
CREATE POLICY "Enable read access for authenticated users" ON departments FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "Enable insert access for authenticated users" ON departments FOR INSERT WITH CHECK (auth.role() = 'authenticated');
CREATE POLICY "Enable update access for authenticated users" ON departments FOR UPDATE USING (auth.role() = 'authenticated');
CREATE POLICY "Enable delete access for authenticated users" ON departments FOR DELETE USING (auth.role() = 'authenticated');

-- Apply similar policies to all tables
DO $$
DECLARE
    table_name TEXT;
    table_names TEXT[] := ARRAY['classes', 'divisions', 'batches', 'faculties', 'subjects', 'classrooms', 'time_slots', 'constraints', 'special_slots', 'timetables', 'timetable_entries', 'timetable_generations'];
BEGIN
    FOREACH table_name IN ARRAY table_names
    LOOP
        EXECUTE format('CREATE POLICY "Enable read access for authenticated users" ON %I FOR SELECT USING (auth.role() = ''authenticated'')', table_name);
        EXECUTE format('CREATE POLICY "Enable insert access for authenticated users" ON %I FOR INSERT WITH CHECK (auth.role() = ''authenticated'')', table_name);
        EXECUTE format('CREATE POLICY "Enable update access for authenticated users" ON %I FOR UPDATE USING (auth.role() = ''authenticated'')', table_name);
        EXECUTE format('CREATE POLICY "Enable delete access for authenticated users" ON %I FOR DELETE USING (auth.role() = ''authenticated'')', table_name);
    END LOOP;
END $$;

-- Insert default time slots (8 AM to 5 PM, 1-hour slots)
INSERT INTO time_slots (day, start_time, end_time, period) VALUES
('monday', '08:00', '09:00', 1),
('monday', '09:00', '10:00', 2),
('monday', '10:00', '11:00', 3),
('monday', '11:00', '12:00', 4),
('monday', '12:00', '13:00', 5),
('monday', '13:00', '14:00', 6),
('monday', '14:00', '15:00', 7),
('monday', '15:00', '16:00', 8),
('monday', '16:00', '17:00', 9),
('tuesday', '08:00', '09:00', 1),
('tuesday', '09:00', '10:00', 2),
('tuesday', '10:00', '11:00', 3),
('tuesday', '11:00', '12:00', 4),
('tuesday', '12:00', '13:00', 5),
('tuesday', '13:00', '14:00', 6),
('tuesday', '14:00', '15:00', 7),
('tuesday', '15:00', '16:00', 8),
('tuesday', '16:00', '17:00', 9),
('wednesday', '08:00', '09:00', 1),
('wednesday', '09:00', '10:00', 2),
('wednesday', '10:00', '11:00', 3),
('wednesday', '11:00', '12:00', 4),
('wednesday', '12:00', '13:00', 5),
('wednesday', '13:00', '14:00', 6),
('wednesday', '14:00', '15:00', 7),
('wednesday', '15:00', '16:00', 8),
('wednesday', '16:00', '17:00', 9),
('thursday', '08:00', '09:00', 1),
('thursday', '09:00', '10:00', 2),
('thursday', '10:00', '11:00', 3),
('thursday', '11:00', '12:00', 4),
('thursday', '12:00', '13:00', 5),
('thursday', '13:00', '14:00', 6),
('thursday', '14:00', '15:00', 7),
('thursday', '15:00', '16:00', 8),
('thursday', '16:00', '17:00', 9),
('friday', '08:00', '09:00', 1),
('friday', '09:00', '10:00', 2),
('friday', '10:00', '11:00', 3),
('friday', '11:00', '12:00', 4),
('friday', '12:00', '13:00', 5),
('friday', '13:00', '14:00', 6),
('friday', '14:00', '15:00', 7),
('friday', '15:00', '16:00', 8),
('friday', '16:00', '17:00', 9),
('saturday', '08:00', '09:00', 1),
('saturday', '09:00', '10:00', 2),
('saturday', '10:00', '11:00', 3),
('saturday', '11:00', '12:00', 4),
('saturday', '12:00', '13:00', 5);

-- Insert default constraints
INSERT INTO constraints (type, description, priority) VALUES
('no_faculty_double_booking', 'Faculty cannot be assigned to multiple classes at the same time', 'high'),
('no_classroom_overlap', 'Classroom cannot be used by multiple classes at the same time', 'high'),
('max_classes_per_day', 'Faculty and students should not exceed maximum classes per day', 'medium'),
('subject_weekly_requirement', 'All subjects must meet their weekly class requirements', 'high'),
('lunch_break', 'Lunch break must be scheduled between 12:00-14:00', 'medium'),
('lab_parallel_batches', 'Practical batches should be scheduled in parallel when possible', 'low');

-- Attendance System Tables

-- Students table
CREATE TABLE students (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id VARCHAR(50) UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    class_id UUID REFERENCES classes(id) ON DELETE SET NULL,
    division_id UUID REFERENCES divisions(id) ON DELETE SET NULL,
    batch_id UUID REFERENCES batches(id) ON DELETE SET NULL,
    phone VARCHAR(20),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- QR Sessions table (for tracking active QR codes)
CREATE TABLE qr_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id VARCHAR(100) UNIQUE NOT NULL,
    session_type VARCHAR(50) CHECK (session_type IN ('class', 'event', 'session')) NOT NULL,
    title VARCHAR(255) NOT NULL,
    subject_id UUID REFERENCES subjects(id) ON DELETE SET NULL,
    class_id UUID REFERENCES classes(id) ON DELETE SET NULL,
    division_id UUID REFERENCES divisions(id) ON DELETE SET NULL,
    batch_id UUID REFERENCES batches(id) ON DELETE SET NULL,
    venue VARCHAR(255) NOT NULL,
    start_time TIMESTAMP WITH TIME ZONE NOT NULL,
    end_time TIMESTAMP WITH TIME ZONE NOT NULL,
    valid_until TIMESTAMP WITH TIME ZONE NOT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    qr_data JSONB NOT NULL,
    created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Attendance Records table
CREATE TABLE attendance_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id UUID REFERENCES students(id) ON DELETE CASCADE,
    qr_session_id UUID REFERENCES qr_sessions(id) ON DELETE CASCADE,
    session_id VARCHAR(100) NOT NULL,
    student_name VARCHAR(255) NOT NULL,
    student_email VARCHAR(255),
    session_title VARCHAR(255) NOT NULL,
    venue VARCHAR(255) NOT NULL,
    marked_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    status VARCHAR(20) CHECK (status IN ('present', 'late', 'absent')) DEFAULT 'present',
    late_by_minutes INTEGER DEFAULT 0,
    geolocation JSONB,
    device_info JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Attendance Reports table (for caching reports)
CREATE TABLE attendance_reports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    report_type VARCHAR(50) NOT NULL,
    title VARCHAR(255) NOT NULL,
    parameters JSONB NOT NULL,
    data JSONB NOT NULL,
    generated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    generated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    expires_at TIMESTAMP WITH TIME ZONE
);

-- Indexes for attendance system
CREATE INDEX idx_students_student_id ON students(student_id);
CREATE INDEX idx_students_class ON students(class_id);
CREATE INDEX idx_students_email ON students(email);
CREATE INDEX idx_qr_sessions_session_id ON qr_sessions(session_id);
CREATE INDEX idx_qr_sessions_active ON qr_sessions(is_active);
CREATE INDEX idx_qr_sessions_valid_until ON qr_sessions(valid_until);
CREATE INDEX idx_attendance_student ON attendance_records(student_id);
CREATE INDEX idx_attendance_session ON attendance_records(qr_session_id);
CREATE INDEX idx_attendance_date ON attendance_records(marked_at);
CREATE INDEX idx_attendance_status ON attendance_records(status);

-- RLS policies for attendance tables
ALTER TABLE students ENABLE ROW LEVEL SECURITY;
ALTER TABLE qr_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE attendance_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE attendance_reports ENABLE ROW LEVEL SECURITY;

-- Apply RLS policies for attendance tables
CREATE POLICY "Enable read access for authenticated users" ON students FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "Enable insert access for authenticated users" ON students FOR INSERT WITH CHECK (auth.role() = 'authenticated');
CREATE POLICY "Enable update access for authenticated users" ON students FOR UPDATE USING (auth.role() = 'authenticated');
CREATE POLICY "Enable delete access for authenticated users" ON students FOR DELETE USING (auth.role() = 'authenticated');

CREATE POLICY "Enable read access for authenticated users" ON qr_sessions FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "Enable insert access for authenticated users" ON qr_sessions FOR INSERT WITH CHECK (auth.role() = 'authenticated');
CREATE POLICY "Enable update access for authenticated users" ON qr_sessions FOR UPDATE USING (auth.role() = 'authenticated');
CREATE POLICY "Enable delete access for authenticated users" ON qr_sessions FOR DELETE USING (auth.role() = 'authenticated');

CREATE POLICY "Enable read access for authenticated users" ON attendance_records FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "Enable insert access for authenticated users" ON attendance_records FOR INSERT WITH CHECK (auth.role() = 'authenticated');
CREATE POLICY "Enable update access for authenticated users" ON attendance_records FOR UPDATE USING (auth.role() = 'authenticated');
CREATE POLICY "Enable delete access for authenticated users" ON attendance_records FOR DELETE USING (auth.role() = 'authenticated');

CREATE POLICY "Enable read access for authenticated users" ON attendance_reports FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "Enable insert access for authenticated users" ON attendance_reports FOR INSERT WITH CHECK (auth.role() = 'authenticated');
CREATE POLICY "Enable update access for authenticated users" ON attendance_reports FOR UPDATE USING (auth.role() = 'authenticated');
CREATE POLICY "Enable delete access for authenticated users" ON attendance_reports FOR DELETE USING (auth.role() = 'authenticated');