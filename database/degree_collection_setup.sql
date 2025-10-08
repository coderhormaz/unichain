-- Setup Degree Certificate Collection
-- Run this SQL in your Supabase SQL Editor to create a separate collection for degree certificates

-- First, check if the certificate_collections table exists
-- If not, create it
CREATE TABLE IF NOT EXISTS certificate_collections (
  id SERIAL PRIMARY KEY,
  collection_name TEXT NOT NULL,
  collection_type TEXT NOT NULL DEFAULT 'event', -- 'event' or 'degree'
  contract_address TEXT NOT NULL,
  chain_id INTEGER NOT NULL DEFAULT 11155111, -- Sepolia testnet
  is_active BOOLEAN DEFAULT true,
  description TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Create index on collection_type and is_active for faster queries
CREATE INDEX IF NOT EXISTS idx_collections_type_active 
ON certificate_collections(collection_type, is_active);

-- Insert Degree Certificate Collection (using the same contract for now, you can change later)
-- Note: Replace '0xYourContractAddress' with your actual contract address
INSERT INTO certificate_collections (
  collection_name,
  collection_type,
  contract_address,
  chain_id,
  is_active,
  description,
  created_at
) VALUES (
  'Degree Certificates 2025',
  'degree',
  '0xB88631B4ae2225b86C0F75D2e968d2018dB4b052', -- Using same contract for now
  11155111, -- Sepolia testnet
  true,
  'Academic degree certificates issued by the university',
  NOW()
)
ON CONFLICT DO NOTHING;

-- Update existing event certificate collection to have proper type
UPDATE certificate_collections
SET collection_type = 'event'
WHERE collection_type IS NULL OR collection_type = '';

-- View all collections
SELECT 
  id,
  collection_name,
  collection_type,
  contract_address,
  chain_id,
  is_active,
  created_at
FROM certificate_collections
ORDER BY created_at DESC;

-- Verify degree collection exists
SELECT * FROM certificate_collections 
WHERE collection_type = 'degree' AND is_active = true;
