// API Route: Update Degree Student
import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, name, degree_program, specialization, graduation_year, gpa } = body;

    // Validate required fields
    if (!id || !name) {
      return NextResponse.json({
        error: 'Missing required fields: id and name'
      }, { status: 400 });
    }

    // Initialize Supabase client
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    );

    // Update the student record
    const { data, error } = await supabase
      .from('degree_students')
      .update({
        name,
        degree_program,
        specialization,
        graduation_year,
        gpa,
        updated_at: new Date().toISOString()
      })
      .eq('id', id)
      .select()
      .single();

    if (error) {
      console.error('Supabase update error:', error);
      return NextResponse.json({
        error: 'Failed to update degree student',
        details: error.message
      }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      message: 'Degree student updated successfully',
      data
    });

  } catch (error: any) {
    console.error('Error updating degree student:', error);
    return NextResponse.json({
      error: 'Failed to update degree student',
      details: error.message
    }, { status: 500 });
  }
}

// API Route: Batch Update Degree Students
export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();
    const { students } = body;

    if (!students || !Array.isArray(students)) {
      return NextResponse.json({
        error: 'Invalid request: students array required'
      }, { status: 400 });
    }

    // Initialize Supabase client
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    );

    const results = [];
    const errors = [];

    // Update each student
    for (const student of students) {
      if (!student.id) {
        errors.push({ student, error: 'Missing student ID' });
        continue;
      }

      const { data, error } = await supabase
        .from('degree_students')
        .update({
          name: student.name,
          degree_program: student.degree_program,
          specialization: student.specialization,
          graduation_year: student.graduation_year,
          gpa: student.gpa,
          updated_at: new Date().toISOString()
        })
        .eq('id', student.id)
        .select()
        .single();

      if (error) {
        errors.push({ student, error: error.message });
      } else {
        results.push(data);
      }
    }

    return NextResponse.json({
      success: true,
      message: `Updated ${results.length} students`,
      updated: results.length,
      failed: errors.length,
      results,
      errors: errors.length > 0 ? errors : undefined
    });

  } catch (error: any) {
    console.error('Error batch updating degree students:', error);
    return NextResponse.json({
      error: 'Failed to batch update degree students',
      details: error.message
    }, { status: 500 });
  }
}
