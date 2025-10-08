import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

export async function POST(request: NextRequest) {
  try {
    console.log('🚀 Setting up degree certificate collection...');

    // Check if certificate_collections table has any data
    const { data: existingCollections, error: checkError } = await supabase
      .from('certificate_collections')
      .select('*')
      .eq('collection_type', 'degree')
      .eq('is_active', true);

    if (checkError) {
      console.error('Error checking collections:', checkError);
      return NextResponse.json(
        { success: false, error: checkError.message },
        { status: 500 }
      );
    }

    if (existingCollections && existingCollections.length > 0) {
      console.log('✅ Degree collection already exists');
      return NextResponse.json({
        success: true,
        message: 'Degree collection already exists',
        collection: existingCollections[0],
      });
    }

    // Get the contract address from event collections (we'll use the same for now)
    const { data: eventCollections } = await supabase
      .from('certificate_collections')
      .select('contract_address')
      .eq('is_active', true)
      .limit(1)
      .single();

    const contractAddress = eventCollections?.contract_address || '0xB88631B4ae2225b86C0F75D2e968d2018dB4b052';

    // Create degree collection
    const { data: newCollection, error: insertError } = await supabase
      .from('certificate_collections')
      .insert({
        collection_name: 'Degree Certificates 2025',
        collection_type: 'degree',
        contract_address: contractAddress,
        chain_id: 11155111, // Sepolia testnet
        is_active: true,
        description: 'Academic degree certificates issued by the university',
      })
      .select()
      .single();

    if (insertError) {
      console.error('Error creating degree collection:', insertError);
      return NextResponse.json(
        { success: false, error: insertError.message },
        { status: 500 }
      );
    }

    console.log('✅ Degree collection created successfully');
    return NextResponse.json({
      success: true,
      message: 'Degree collection created successfully',
      collection: newCollection,
    });

  } catch (error: any) {
    console.error('❌ Setup error:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to setup degree collection' },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    // Get all collections
    const { data: collections, error } = await supabase
      .from('certificate_collections')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      return NextResponse.json(
        { success: false, error: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      collections,
      eventCollections: collections?.filter(c => c.collection_type === 'event'),
      degreeCollections: collections?.filter(c => c.collection_type === 'degree'),
    });

  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
