import { NextResponse } from 'next/server'

export async function GET() {
  return NextResponse.json({ 
    message: 'Please create the table manually in Supabase SQL Editor',
    instructions: [
      '1. Go to your Supabase project dashboard',
      '2. Navigate to SQL Editor',
      '3. Create a new query and paste the following SQL:',
      '',
      'CREATE TABLE IF NOT EXISTS certificate_students (',
      '  id SERIAL PRIMARY KEY,',
      '  name VARCHAR(255) NOT NULL,',
      '  uploaded_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),',
      '  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()',
      ');',
      '',
      'CREATE INDEX IF NOT EXISTS idx_certificate_students_name ON certificate_students(name);',
      'CREATE INDEX IF NOT EXISTS idx_certificate_students_created_at ON certificate_students(created_at);',
      '',
      'ALTER TABLE certificate_students ENABLE ROW LEVEL SECURITY;',
      '',
      'CREATE POLICY "Allow all operations on certificate_students" ON certificate_students',
      '  FOR ALL USING (true) WITH CHECK (true);'
    ]
  })
}
