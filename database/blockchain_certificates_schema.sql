-- Blockchain Certificate NFT Schema
-- Run this in Supabase SQL Editor to add blockchain certificate support

-- Create certificate_collections table (one collection for all event certificates)
CREATE TABLE IF NOT EXISTS certificate_collections (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    description TEXT,
    contract_address VARCHAR(42) NOT NULL UNIQUE,
    chain_id INTEGER NOT NULL,
    deployer_address VARCHAR(42) NOT NULL,
    deployment_tx_hash VARCHAR(66),
    deployment_block_number BIGINT,
    total_minted INTEGER DEFAULT 0,
    max_supply INTEGER,
    base_uri TEXT,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create certificate_metadata table (stores certificate details before minting)
CREATE TABLE IF NOT EXISTS certificate_metadata (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    collection_id UUID REFERENCES certificate_collections(id) ON DELETE CASCADE,
    student_id INTEGER,
    roll_number VARCHAR(50),
    student_name VARCHAR(255) NOT NULL,
    event_name VARCHAR(255) NOT NULL,
    event_type VARCHAR(100),
    event_date DATE,
    achievement VARCHAR(255),
    description TEXT,
    issue_date DATE NOT NULL,
    issuer_name VARCHAR(255),
    issuer_designation VARCHAR(255),
    metadata_uri TEXT,
    ipfs_hash VARCHAR(100),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create blockchain_certificates table (tracks minted NFTs)
CREATE TABLE IF NOT EXISTS blockchain_certificates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    collection_id UUID REFERENCES certificate_collections(id) ON DELETE CASCADE,
    metadata_id UUID REFERENCES certificate_metadata(id) ON DELETE SET NULL,
    token_id BIGINT NOT NULL,
    recipient_address VARCHAR(42) NOT NULL,
    student_id INTEGER,
    roll_number VARCHAR(50),
    student_name VARCHAR(255) NOT NULL,
    certificate_type VARCHAR(100) NOT NULL DEFAULT 'event',
    event_name VARCHAR(255),
    issue_date DATE NOT NULL,
    
    -- Blockchain tracking
    mint_tx_hash VARCHAR(66) NOT NULL,
    mint_block_number BIGINT,
    mint_timestamp TIMESTAMP WITH TIME ZONE,
    gas_used BIGINT,
    gas_price BIGINT,
    
    -- NFT metadata
    token_uri TEXT,
    metadata_uri TEXT,
    ipfs_hash VARCHAR(100),
    
    -- Status tracking
    status VARCHAR(50) DEFAULT 'minted',
    is_verified BOOLEAN DEFAULT false,
    verification_date TIMESTAMP WITH TIME ZONE,
    
    -- Additional data
    metadata_json JSONB,
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    
    UNIQUE(collection_id, token_id)
);

-- Create minting_queue table (for batch minting operations)
CREATE TABLE IF NOT EXISTS minting_queue (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    collection_id UUID REFERENCES certificate_collections(id) ON DELETE CASCADE,
    metadata_ids UUID[] NOT NULL,
    recipient_addresses TEXT[] NOT NULL,
    status VARCHAR(50) DEFAULT 'pending',
    total_certificates INTEGER NOT NULL,
    minted_count INTEGER DEFAULT 0,
    failed_count INTEGER DEFAULT 0,
    batch_tx_hash VARCHAR(66),
    error_message TEXT,
    started_at TIMESTAMP WITH TIME ZONE,
    completed_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create blockchain_transactions table (audit trail)
CREATE TABLE IF NOT EXISTS blockchain_transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    transaction_type VARCHAR(50) NOT NULL,
    tx_hash VARCHAR(66) NOT NULL UNIQUE,
    from_address VARCHAR(42) NOT NULL,
    to_address VARCHAR(42),
    contract_address VARCHAR(42),
    chain_id INTEGER NOT NULL,
    block_number BIGINT,
    gas_used BIGINT,
    gas_price BIGINT,
    value VARCHAR(100),
    status VARCHAR(50) DEFAULT 'pending',
    error_message TEXT,
    metadata JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    confirmed_at TIMESTAMP WITH TIME ZONE
);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_certificates_collection_id ON blockchain_certificates(collection_id);
CREATE INDEX IF NOT EXISTS idx_certificates_student_id ON blockchain_certificates(student_id);
CREATE INDEX IF NOT EXISTS idx_certificates_roll_number ON blockchain_certificates(roll_number);
CREATE INDEX IF NOT EXISTS idx_certificates_recipient ON blockchain_certificates(recipient_address);
CREATE INDEX IF NOT EXISTS idx_certificates_token_id ON blockchain_certificates(token_id);
CREATE INDEX IF NOT EXISTS idx_certificates_tx_hash ON blockchain_certificates(mint_tx_hash);
CREATE INDEX IF NOT EXISTS idx_certificates_status ON blockchain_certificates(status);
CREATE INDEX IF NOT EXISTS idx_certificates_created ON blockchain_certificates(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_metadata_collection_id ON certificate_metadata(collection_id);
CREATE INDEX IF NOT EXISTS idx_metadata_student_id ON certificate_metadata(student_id);
CREATE INDEX IF NOT EXISTS idx_metadata_roll_number ON certificate_metadata(roll_number);

CREATE INDEX IF NOT EXISTS idx_queue_collection_id ON minting_queue(collection_id);
CREATE INDEX IF NOT EXISTS idx_queue_status ON minting_queue(status);

CREATE INDEX IF NOT EXISTS idx_tx_hash ON blockchain_transactions(tx_hash);
CREATE INDEX IF NOT EXISTS idx_tx_type ON blockchain_transactions(transaction_type);
CREATE INDEX IF NOT EXISTS idx_tx_status ON blockchain_transactions(status);

-- Create updated_at trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Add updated_at triggers
DROP TRIGGER IF EXISTS update_certificate_collections_updated_at ON certificate_collections;
CREATE TRIGGER update_certificate_collections_updated_at 
    BEFORE UPDATE ON certificate_collections 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_certificate_metadata_updated_at ON certificate_metadata;
CREATE TRIGGER update_certificate_metadata_updated_at 
    BEFORE UPDATE ON certificate_metadata 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_blockchain_certificates_updated_at ON blockchain_certificates;
CREATE TRIGGER update_blockchain_certificates_updated_at 
    BEFORE UPDATE ON blockchain_certificates 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_minting_queue_updated_at ON minting_queue;
CREATE TRIGGER update_minting_queue_updated_at 
    BEFORE UPDATE ON minting_queue 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Enable Row Level Security
ALTER TABLE certificate_collections ENABLE ROW LEVEL SECURITY;
ALTER TABLE certificate_metadata ENABLE ROW LEVEL SECURITY;
ALTER TABLE blockchain_certificates ENABLE ROW LEVEL SECURITY;
ALTER TABLE minting_queue ENABLE ROW LEVEL SECURITY;
ALTER TABLE blockchain_transactions ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for authenticated users
CREATE POLICY "Allow read access to certificate_collections" ON certificate_collections
    FOR SELECT USING (true);

CREATE POLICY "Allow insert access to certificate_collections for authenticated users" ON certificate_collections
    FOR INSERT WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Allow update access to certificate_collections for authenticated users" ON certificate_collections
    FOR UPDATE USING (auth.role() = 'authenticated');

CREATE POLICY "Allow read access to certificate_metadata" ON certificate_metadata
    FOR SELECT USING (true);

CREATE POLICY "Allow insert access to certificate_metadata for authenticated users" ON certificate_metadata
    FOR INSERT WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Allow update access to certificate_metadata for authenticated users" ON certificate_metadata
    FOR UPDATE USING (auth.role() = 'authenticated');

CREATE POLICY "Allow read access to blockchain_certificates" ON blockchain_certificates
    FOR SELECT USING (true);

CREATE POLICY "Allow insert access to blockchain_certificates for authenticated users" ON blockchain_certificates
    FOR INSERT WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Allow update access to blockchain_certificates for authenticated users" ON blockchain_certificates
    FOR UPDATE USING (auth.role() = 'authenticated');

CREATE POLICY "Allow read access to minting_queue" ON minting_queue
    FOR SELECT USING (true);

CREATE POLICY "Allow insert access to minting_queue for authenticated users" ON minting_queue
    FOR INSERT WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Allow update access to minting_queue for authenticated users" ON minting_queue
    FOR UPDATE USING (auth.role() = 'authenticated');

CREATE POLICY "Allow read access to blockchain_transactions" ON blockchain_transactions
    FOR SELECT USING (true);

CREATE POLICY "Allow insert access to blockchain_transactions for authenticated users" ON blockchain_transactions
    FOR INSERT WITH CHECK (auth.role() = 'authenticated');

-- Create helper functions

-- Function to get certificate by token ID
CREATE OR REPLACE FUNCTION get_certificate_by_token_id(
    p_collection_id UUID,
    p_token_id BIGINT
)
RETURNS TABLE (
    certificate_id UUID,
    token_id BIGINT,
    student_name VARCHAR,
    roll_number VARCHAR,
    event_name VARCHAR,
    issue_date DATE,
    recipient_address VARCHAR,
    token_uri TEXT,
    mint_tx_hash VARCHAR,
    status VARCHAR
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        bc.id,
        bc.token_id,
        bc.student_name,
        bc.roll_number,
        bc.event_name,
        bc.issue_date,
        bc.recipient_address,
        bc.token_uri,
        bc.mint_tx_hash,
        bc.status
    FROM blockchain_certificates bc
    WHERE bc.collection_id = p_collection_id AND bc.token_id = p_token_id;
END;
$$ LANGUAGE plpgsql;

-- Function to get certificates by student
CREATE OR REPLACE FUNCTION get_certificates_by_student(
    p_student_id INTEGER
)
RETURNS TABLE (
    certificate_id UUID,
    token_id BIGINT,
    collection_name VARCHAR,
    event_name VARCHAR,
    certificate_type VARCHAR,
    issue_date DATE,
    recipient_address VARCHAR,
    token_uri TEXT,
    mint_tx_hash VARCHAR,
    status VARCHAR,
    created_at TIMESTAMP WITH TIME ZONE
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        bc.id,
        bc.token_id,
        cc.name,
        bc.event_name,
        bc.certificate_type,
        bc.issue_date,
        bc.recipient_address,
        bc.token_uri,
        bc.mint_tx_hash,
        bc.status,
        bc.created_at
    FROM blockchain_certificates bc
    JOIN certificate_collections cc ON bc.collection_id = cc.id
    WHERE bc.student_id = p_student_id
    ORDER BY bc.created_at DESC;
END;
$$ LANGUAGE plpgsql;

-- Function to get collection statistics
CREATE OR REPLACE FUNCTION get_collection_stats(p_collection_id UUID)
RETURNS TABLE (
    total_minted BIGINT,
    total_students BIGINT,
    certificates_this_month BIGINT,
    pending_queue BIGINT
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        COUNT(*)::BIGINT as total_minted,
        COUNT(DISTINCT student_id)::BIGINT as total_students,
        COUNT(*) FILTER (WHERE DATE_TRUNC('month', created_at) = DATE_TRUNC('month', CURRENT_DATE))::BIGINT as certificates_this_month,
        (SELECT COUNT(*)::BIGINT FROM minting_queue WHERE collection_id = p_collection_id AND status = 'pending') as pending_queue
    FROM blockchain_certificates
    WHERE collection_id = p_collection_id;
END;
$$ LANGUAGE plpgsql;

-- Insert default collection (ETH Sepolia)
INSERT INTO certificate_collections (
    name, 
    description, 
    contract_address, 
    chain_id, 
    deployer_address,
    base_uri,
    is_active
) VALUES (
    'Event Certificates Collection',
    'Official event and achievement certificates issued as NFTs on Ethereum Sepolia testnet',
    '0xB88631B4ae2225b86C0F75D2e968d2018dB4b052',
    11155111,
    '0x0000000000000000000000000000000000000000',
    'ipfs://',
    true
) ON CONFLICT (contract_address) DO NOTHING;

-- Create view for easy certificate lookup
CREATE OR REPLACE VIEW v_certificates_with_collection AS
SELECT 
    bc.id,
    bc.token_id,
    bc.student_name,
    bc.roll_number,
    bc.event_name,
    bc.certificate_type,
    bc.issue_date,
    bc.recipient_address,
    bc.token_uri,
    bc.mint_tx_hash,
    bc.status,
    bc.created_at,
    cc.name as collection_name,
    cc.contract_address,
    cc.chain_id
FROM blockchain_certificates bc
JOIN certificate_collections cc ON bc.collection_id = cc.id;

COMMENT ON TABLE certificate_collections IS 'Stores NFT collection details for certificate contracts';
COMMENT ON TABLE certificate_metadata IS 'Stores certificate metadata before minting';
COMMENT ON TABLE blockchain_certificates IS 'Tracks all minted certificate NFTs';
COMMENT ON TABLE minting_queue IS 'Queue for batch minting operations';
COMMENT ON TABLE blockchain_transactions IS 'Audit trail for all blockchain transactions';
