-- Create the certificate_students table for storing uploaded student names
CREATE TABLE IF NOT EXISTS certificate_students (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    uploaded_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create an index on the name field for faster searches
CREATE INDEX IF NOT EXISTS idx_certificate_students_name ON certificate_students(name);

-- Create an index on created_at for sorting
CREATE INDEX IF NOT EXISTS idx_certificate_students_created_at ON certificate_students(created_at);

-- Enable Row Level Security (RLS)
ALTER TABLE certificate_students ENABLE ROW LEVEL SECURITY;

-- Create a simple policy that allows all operations for everyone (more permissive)
CREATE POLICY "Allow all operations on certificate_students" ON certificate_students
    FOR ALL USING (true) WITH CHECK (true);

-- Create the degree_students table for storing uploaded degree student names
CREATE TABLE IF NOT EXISTS degree_students (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    degree_program VARCHAR(255) DEFAULT 'Bachelor of Technology',
    specialization VARCHAR(255) DEFAULT 'Computer Science Engineering',
    graduation_year INTEGER DEFAULT EXTRACT(YEAR FROM CURRENT_DATE),
    gpa DECIMAL(3,2) DEFAULT 8.50,
    uploaded_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for the degree_students table
CREATE INDEX IF NOT EXISTS idx_degree_students_name ON degree_students(name);
CREATE INDEX IF NOT EXISTS idx_degree_students_created_at ON degree_students(created_at);
CREATE INDEX IF NOT EXISTS idx_degree_students_degree_program ON degree_students(degree_program);

-- Enable Row Level Security for degree_students
ALTER TABLE degree_students ENABLE ROW LEVEL SECURITY;

-- Create a simple policy that allows all operations for everyone
CREATE POLICY "Allow all operations on degree_students" ON degree_students
    FOR ALL USING (true) WITH CHECK (true);
