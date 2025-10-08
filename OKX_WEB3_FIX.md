# OKX Web3 Explorer - NFT Storage Method Fix

## Issue
OKX Web3 Explorer showing "Unknown NFT Storage Method" for our certificate NFTs.

## Root Cause
OKX Web3 requires OpenSea-compatible metadata standards with specific fields and proper HTTP gateway URLs instead of `ipfs://` URIs.

## Solution Applied

### 1. Updated Metadata Structure (lighthouse-service.ts)

**Added OpenSea Standard Fields:**
- ✅ `background_color`: For better display on explorers
- ✅ `external_url`: Link to certificate verification page
- ✅ `display_type` for date attributes: Better date rendering
- ✅ Additional attributes: Blockchain, Storage provider info

**Image URL Format:**
- Changed from: `ipfs://QmHash...`
- Changed to: `https://gateway.lighthouse.storage/ipfs/QmHash...`
- Reason: OKX needs HTTP URLs to fetch and display images

### 2. Enhanced Attributes

**Added Metadata Attributes:**
```json
{
  "trait_type": "Blockchain",
  "value": "Ethereum Sepolia"
}
```

```json
{
  "trait_type": "Storage",
  "value": "IPFS/Lighthouse"
}
```

```json
{
  "trait_type": "Issue Date",
  "value": "2025-01-08",
  "display_type": "date"
}
```

### 3. OpenSea Metadata Standard Compliance

**Complete Metadata Structure:**
```json
{
  "name": "Event Participation - John Doe",
  "description": "Certificate of Event Participation awarded to John Doe on 2025-01-08",
  "image": "https://gateway.lighthouse.storage/ipfs/QmXXXXXX",
  "external_url": "http://localhost:3001/verify",
  "background_color": "FFFFFF",
  "attributes": [
    {
      "trait_type": "Student Name",
      "value": "John Doe"
    },
    {
      "trait_type": "Event Name",
      "value": "Event Participation"
    },
    {
      "trait_type": "Issue Date",
      "value": "2025-01-08",
      "display_type": "date"
    },
    {
      "trait_type": "Certificate Type",
      "value": "Event Certificate"
    },
    {
      "trait_type": "Blockchain",
      "value": "Ethereum Sepolia"
    },
    {
      "trait_type": "Storage",
      "value": "IPFS/Lighthouse"
    }
  ]
}
```

## How to Test

### 1. Check Existing NFTs on OKX Web3
1. Go to: https://www.okx.com/web3/explorer/sepolia/token-nft/0xB88631B4ae2225b86C0F75D2e968d2018dB4b052
2. View any token (Token ID 1-15)
3. Should now show proper metadata and image

### 2. Mint New NFTs with Fixed Metadata
1. Go to certificates page: `http://localhost:3001/admin/certificates`
2. Select certificate type from dropdown
3. Upload Excel file with student names
4. Click "Mint X NFTs"
5. After minting, check on OKX Web3 Explorer

### 3. Verify Metadata Directly
Run this command to check metadata:
```bash
node scripts/check-nft-metadata.js [TOKEN_ID]
```

## Expected Results

✅ **OKX Web3 Explorer Should Show:**
- Certificate name and description
- Certificate image (PNG, 1200x900)
- All attributes properly formatted
- Storage method: "IPFS/Lighthouse" (not "Unknown")
- Proper trait types with values

✅ **Image Display:**
- Images should load via Lighthouse gateway
- No "Unknown NFT Storage Method" error
- Proper thumbnail and full-size view

## Additional Notes

### Why OKX Needs This Format
- OKX Web3 uses OpenSea metadata standards
- They index NFTs by fetching tokenURI and parsing JSON
- HTTP URLs are required (not `ipfs://` URIs)
- Specific attribute structure expected

### Gateway Options
If Lighthouse gateway is slow, you can use alternatives:
1. `https://ipfs.io/ipfs/[HASH]`
2. `https://cloudflare-ipfs.com/ipfs/[HASH]`
3. `https://gateway.pinata.cloud/ipfs/[HASH]`

Update in `.env`:
```
NEXT_PUBLIC_LIGHTHOUSE_GATEWAY=https://ipfs.io/ipfs
```

### Indexing Time
- New NFTs may take 5-10 minutes to appear on OKX
- Metadata updates take 15-30 minutes to reflect
- Images are cached, may need force refresh

## Troubleshooting

### If Still Showing "Unknown"
1. Check tokenURI returns proper JSON:
   ```bash
   curl https://gateway.lighthouse.storage/ipfs/[METADATA_HASH]
   ```

2. Verify image URL is accessible:
   ```bash
   curl -I https://gateway.lighthouse.storage/ipfs/[IMAGE_HASH]
   ```

3. Wait 30 minutes for OKX to re-index

4. Try different gateway in metadata

### If Image Not Loading
1. Check IPFS hash is correct
2. Try multiple gateways
3. Verify image format is PNG (not SVG)
4. Check image size is reasonable (<5MB)

## Contract Information

**Deployed Contract:**
- Address: `0xB88631B4ae2225b86C0F75D2e968d2018dB4b052`
- Network: Ethereum Sepolia Testnet
- Standard: ERC721URIStorage (OpenZeppelin)

**Total NFTs Minted:** 15 tokens (as of last check)

## Files Modified

1. `src/lib/lighthouse-service.ts`
   - Updated `CertificateMetadata` interface
   - Enhanced `generateCertificateMetadata()` function
   - Added OpenSea standard fields
   - Improved attribute structure

## Next Steps

1. ✅ Monitor OKX Web3 for proper display
2. ✅ Test with newly minted certificates
3. ⏳ Consider adding animation_url for interactive certificates
4. ⏳ Add support for multiple languages in metadata
5. ⏳ Implement metadata refresh endpoint

---

**Last Updated:** January 8, 2025
**Status:** ✅ Fixed and Deployed
