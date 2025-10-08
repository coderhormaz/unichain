-- Add blockchain fields to certificate_students table

-- Add new columns for blockchain data
ALTER TABLE certificate_students 
ADD COLUMN IF NOT EXISTS blockchain_token_id INTEGER,
ADD COLUMN IF NOT EXISTS blockchain_tx_hash TEXT,
ADD COLUMN IF NOT EXISTS blockchain_minted BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS blockchain_minted_at TIMESTAMP,
ADD COLUMN IF NOT EXISTS wallet_address TEXT,
ADD COLUMN IF NOT EXISTS email TEXT;

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_certificate_students_blockchain_token_id 
ON certificate_students(blockchain_token_id);

CREATE INDEX IF NOT EXISTS idx_certificate_students_blockchain_minted 
ON certificate_students(blockchain_minted);

CREATE INDEX IF NOT EXISTS idx_certificate_students_wallet_address 
ON certificate_students(wallet_address);

-- Create table for blockchain configuration
CREATE TABLE IF NOT EXISTS blockchain_config (
  id SERIAL PRIMARY KEY,
  contract_address TEXT NOT NULL,
  chain_id INTEGER NOT NULL,
  network_name TEXT NOT NULL,
  deployer_address TEXT,
  total_minted INTEGER DEFAULT 0,
  last_minted_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Create table for minting history
CREATE TABLE IF NOT EXISTS certificate_minting_history (
  id SERIAL PRIMARY KEY,
  student_id INTEGER REFERENCES certificate_students(id),
  token_id INTEGER,
  transaction_hash TEXT NOT NULL,
  wallet_address TEXT NOT NULL,
  event_name TEXT,
  issue_date TEXT,
  minted_at TIMESTAMP DEFAULT NOW(),
  gas_used TEXT,
  gas_price TEXT,
  status TEXT DEFAULT 'success'
);

-- Create index for minting history
CREATE INDEX IF NOT EXISTS idx_minting_history_student_id 
ON certificate_minting_history(student_id);

CREATE INDEX IF NOT EXISTS idx_minting_history_token_id 
ON certificate_minting_history(token_id);

CREATE INDEX IF NOT EXISTS idx_minting_history_transaction_hash 
ON certificate_minting_history(transaction_hash);

-- Add comment
COMMENT ON TABLE certificate_students IS 'Stores student information and blockchain certificate data';
COMMENT ON TABLE blockchain_config IS 'Stores blockchain configuration for certificate NFT contract';
COMMENT ON TABLE certificate_minting_history IS 'Tracks the history of certificate minting operations';
