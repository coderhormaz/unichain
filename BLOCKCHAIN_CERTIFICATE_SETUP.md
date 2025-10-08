# Blockchain Certificate System - Complete Setup Guide

## 🎯 Overview

This system allows you to mint event certificates as NFTs on the blockchain with **zero user interaction** - all wallet management, gas fees, and signing is handled server-side using your configured private key.

## 📋 Features

- ✅ **Single NFT Collection**: All certificates in one smart contract
- ✅ **Automated Minting**: Server-side wallet handles all transactions
- ✅ **No User Wallets Required**: System generates wallets automatically
- ✅ **Gas Fee Management**: All fees paid from deployer wallet
- ✅ **Batch Minting**: Mint hundreds of certificates in one transaction
- ✅ **IPFS Ready**: Metadata storage support
- ✅ **Verification System**: Public verification via blockchain

## 🚀 Quick Start

### Step 1: Install Dependencies

```bash
npm install
```

This installs:
- `ethers` - Blockchain interaction library
- Smart contract dependencies

### Step 2: Setup Environment Variables

Create `.env.local` file:

```env
# Supabase (existing)
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key

# Blockchain Configuration
DEPLOYER_PRIVATE_KEY=0xyour_private_key_here
NEXT_PUBLIC_CONTRACT_ADDRESS=0xYourDeployedContractAddress
NEXT_PUBLIC_CHAIN_ID=1301
NEXT_PUBLIC_RPC_URL=https://sepolia.unichain.org

# Optional: IPFS for metadata
PINATA_API_KEY=your_pinata_api_key
PINATA_SECRET_KEY=your_pinata_secret_key
```

### Step 3: Deploy Smart Contract

#### Option A: Using Remix IDE (Easiest)

1. Go to [Remix IDE](https://remix.ethereum.org/)
2. Create new file `EventCertificateNFT.sol`
3. Copy contract from `contracts/EventCertificateNFT.sol`
4. Install `@openzeppelin/contracts` in Remix
5. Compile with Solidity 0.8.20+
6. Deploy:
   - Select "Injected Provider - MetaMask"
   - Connect your wallet (with gas money)
   - Click "Deploy"
   - Copy deployed contract address
7. Update `NEXT_PUBLIC_CONTRACT_ADDRESS` in `.env.local`

#### Option B: Using Hardhat

```bash
# Install Hardhat
npm install --save-dev hardhat @nomicfoundation/hardhat-toolbox

# Initialize Hardhat
npx hardhat init

# Copy contract to contracts/
# Update hardhat.config.js with network settings

# Deploy
npx hardhat run scripts/deploy.js --network unichain
```

### Step 4: Update Database

Run the SQL migration in your Supabase dashboard:

```sql
-- Copy and run the SQL from database/certificate_blockchain_schema.sql
```

This adds:
- `blockchain_token_id` - Token ID on blockchain
- `blockchain_tx_hash` - Transaction hash
- `blockchain_minted` - Minting status
- `wallet_address` - Generated wallet address
- Tracking tables for history

### Step 5: Get Test Tokens (Testnet Only)

For Unichain Sepolia testnet:
1. Get your deployer wallet address
2. Visit [Unichain Faucet](https://faucet.unichain.org/)
3. Request test ETH
4. Wait for confirmation

## 💰 Wallet Management

### Server-Side Wallet (Deployer)

The deployer wallet (from `DEPLOYER_PRIVATE_KEY`):
- Pays all gas fees
- Signs all transactions
- Owns the NFT contract
- No user interaction needed

**Security**: 
- Never commit `.env.local` to git
- Use separate wallet for production
- Keep private key secure
- Monitor wallet balance

### Student Wallets (Auto-Generated)

For each student, the system:
1. Generates a new Ethereum wallet
2. Mints NFT to that address
3. Saves wallet info to database
4. Student can import wallet using private key

**Private keys are logged** during minting - save them securely!

## 🎨 Using the System

### 1. Upload Student Names

Upload Excel file with student names (one column).

### 2. Mint Certificates

Click "Mint to Blockchain" button:

```typescript
// System automatically:
- Generates wallet for each student
- Creates metadata
- Batch mints all NFTs
- Pays gas fees from deployer wallet
- Updates database with token IDs
```

### 3. View Results

See:
- Transaction hash
- Token IDs
- Generated wallet addresses
- Gas costs

### 4. Verify Certificates

Anyone can verify using token ID:
```
https://your-app.com/verify?tokenId=123
```

## 📡 API Endpoints

### Mint Certificate(s)

```typescript
// Single mint
POST /api/mint-certificate
{
  "action": "mint-single",
  "data": {
    "studentName": "John Doe",
    "eventName": "Excellence Award",
    "issueDate": "January 1, 2025"
  }
}

// Batch mint
POST /api/mint-certificate
{
  "action": "mint-batch",
  "data": {
    "certificates": [...]
  }
}

// Mint all from database
POST /api/mint-certificate
{
  "action": "mint-all"
}
```

### Verify Certificate

```typescript
GET /api/verify-certificate?action=verify&tokenId=123

Response:
{
  "success": true,
  "isValid": true
}
```

### Get Certificate Details

```typescript
GET /api/verify-certificate?action=details&tokenId=123

Response:
{
  "success": true,
  "data": {
    "studentName": "John Doe",
    "eventName": "Excellence Award",
    "issueDate": "January 1, 2025",
    "timestamp": 1234567890,
    "isValid": true
  }
}
```

### Estimate Gas Costs

```typescript
GET /api/estimate-gas?count=100

Response:
{
  "success": true,
  "gasPrice": "25.5",
  "estimatedGas": "10000000",
  "estimatedCostETH": "0.255",
  "estimatedCostWei": "255000000000000000"
}
```

## 🔧 Smart Contract Functions

### Main Functions

```solidity
// Mint single certificate
function mintCertificate(
    address recipient,
    string memory studentName,
    string memory eventName,
    string memory issueDate,
    string memory metadataURI
) public onlyOwner returns (uint256)

// Batch mint (gas efficient!)
function batchMintCertificates(
    address[] memory recipients,
    string[] memory studentNames,
    string[] memory eventNames,
    string[] memory issueDates,
    string[] memory metadataURIs
) public onlyOwner returns (uint256[])

// Verify certificate
function verifyCertificate(uint256 tokenId) 
    public view returns (bool)

// Get details
function getCertificateDetails(uint256 tokenId) 
    public view returns (...)

// Revoke (if needed)
function revokeCertificate(uint256 tokenId) 
    public onlyOwner
```

## 💡 Integration Examples

### Frontend Button Component

```typescript
'use client'
import { useState } from 'react'

export function MintButton() {
  const [loading, setLoading] = useState(false)
  
  const handleMint = async () => {
    setLoading(true)
    try {
      const response = await fetch('/api/mint-certificate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'mint-all'
        })
      })
      
      const result = await response.json()
      
      if (result.success) {
        alert(`Successfully minted ${result.tokenIds.length} certificates!`)
      } else {
        alert(`Error: ${result.error}`)
      }
    } catch (error) {
      alert('Failed to mint certificates')
    }
    setLoading(false)
  }
  
  return (
    <button onClick={handleMint} disabled={loading}>
      {loading ? 'Minting...' : 'Mint All to Blockchain'}
    </button>
  )
}
```

## 🔐 Security Best Practices

1. **Private Key Management**
   - Never commit `.env.local` to version control
   - Use separate wallets for dev/prod
   - Consider hardware wallet for production
   - Rotate keys periodically

2. **Access Control**
   - Only admin users can trigger minting
   - Verify user authentication in API routes
   - Rate limit API endpoints

3. **Gas Management**
   - Monitor deployer wallet balance
   - Set alerts for low balance
   - Use gas price estimation before minting
   - Consider gas price limits

4. **Error Handling**
   - Log all blockchain transactions
   - Save failed mints for retry
   - Implement transaction monitoring
   - Handle network errors gracefully

## 📊 Gas Cost Estimates

Average costs per operation (testnet/mainnet may vary):

| Operation | Gas Units | Cost @ 25 Gwei | Cost @ 50 Gwei |
|-----------|-----------|----------------|----------------|
| Single Mint | ~150,000 | $0.10 | $0.20 |
| Batch 10 | ~1,000,000 | $0.65 | $1.30 |
| Batch 100 | ~10,000,000 | $6.50 | $13.00 |

**Pro Tip**: Batch minting is ~30% more efficient than individual mints!

## 🐛 Troubleshooting

### Issue: "DEPLOYER_PRIVATE_KEY not configured"
**Solution**: Add private key to `.env.local` file

### Issue: "Insufficient funds for gas"
**Solution**: Send ETH to deployer wallet address

### Issue: "Contract not deployed"
**Solution**: Deploy contract and update `NEXT_PUBLIC_CONTRACT_ADDRESS`

### Issue: Transaction fails
**Solution**: 
- Check wallet has enough ETH
- Verify contract address is correct
- Check network connectivity
- Review gas price settings

## 🚢 Production Deployment

### Checklist

- [ ] Smart contract audited
- [ ] Contract deployed to mainnet
- [ ] Environment variables configured
- [ ] Database migrations run
- [ ] Deployer wallet funded
- [ ] Backup private keys securely
- [ ] Set up monitoring/alerts
- [ ] Test end-to-end flow
- [ ] Document wallet recovery process
- [ ] Set up gas price limits

### Mainnet Networks

```env
# Ethereum Mainnet
NEXT_PUBLIC_RPC_URL=https://eth-mainnet.g.alchemy.com/v2/YOUR_KEY
NEXT_PUBLIC_CHAIN_ID=1

# Polygon
NEXT_PUBLIC_RPC_URL=https://polygon-rpc.com
NEXT_PUBLIC_CHAIN_ID=137

# Unichain (when available)
NEXT_PUBLIC_RPC_URL=https://mainnet.unichain.org
NEXT_PUBLIC_CHAIN_ID=TBD
```

## 📞 Support

For issues or questions:
1. Check troubleshooting section
2. Review contract events on block explorer
3. Check API logs for error messages
4. Verify environment configuration

## 🎉 Success Metrics

Track these metrics:
- Total certificates minted
- Total gas spent
- Average mint time
- Success/failure rate
- User satisfaction

---

**Built with ❤️ for automated, gasless certificate distribution**
