import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'

export async function GET() {
  try {
    // Test the connection and check if table exists
    const { data, error } = await supabase
      .from('certificate_students')
      .select('count', { count: 'exact', head: true })

    if (error) {
      return NextResponse.json({ 
        error: error.message,
        code: error.code,
        details: error.details 
      }, { status: 500 })
    }

    return NextResponse.json({ 
      success: true, 
      message: 'Table exists and is accessible',
      count: data?.length || 0
    })
  } catch (error) {
    return NextResponse.json({ 
      error: 'Connection failed',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 })
  }
}
