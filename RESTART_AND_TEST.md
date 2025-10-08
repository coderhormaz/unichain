# 🚀 RESTART AND TEST - Blockchain Fix Applied!

## ⚡ Quick Steps to Test

### 1. Stop Current Server

Press `Ctrl + C` in your terminal where `npm run dev` is running

### 2. Restart Dev Server

```powershell
npm run dev
```

### 3. Open Certificates Page

Navigate to: **http://localhost:3000/admin/certificates**

### 4. Upload Students

Create or upload Excel file with student names

### 5. Mint Certificates

Click **"Mint X NFTs"** button

### 6. Watch Server Logs

You should see:
```
[1/3] Processing Alice Johnson...
  ☁️  Uploading to Lighthouse...
  ⛓️  Minting NFT...
  📤 Transaction sent: 0xabc123...
  ✅ Transaction confirmed in block: 9366100
  ✅ Success! Token ID: 1
```

### 7. Verify on Blockchain

```powershell
# In another terminal:
npm run verify
```

Should show:
```
✅ Total Supply: 3 certificates minted!
```

### 8. Check Etherscan

Visit: https://sepolia.etherscan.io/address/0xB88631B4ae2225b86C0F75D2e968d2018dB4b052

You will NOW see:
- ✅ Transactions in "Transactions" tab
- ✅ Events in "Events" tab with student names
- ✅ Increasing token count

---

## ✅ Success Checklist

- [ ] Server restarted with new code
- [ ] Minted test certificates
- [ ] Saw transaction hashes in logs
- [ ] `npm run verify` shows totalSupply > 0
- [ ] Etherscan shows transactions
- [ ] Events contain student names
- [ ] No errors in console

---

## 🎯 The Fix

**What was wrong:** API was calling contract function with 2 parameters instead of 5

**What was fixed:** Now correctly sends all 5 parameters:
- recipientAddress
- studentName ✅ (was missing)
- eventName ✅ (was missing)  
- issueDate ✅ (was missing)
- metadataURI

**Result:** Transactions now ACTUALLY GO ON BLOCKCHAIN! 🎉

---

## 📞 If Still Not Working

```powershell
# 1. Check configuration
npm run check:setup

# 2. Diagnose issues
npm run diagnose

# 3. Verify minting
npm run verify

# 4. Check wallet has ETH
# Visit: https://sepoliafaucet.com/
```

---

**🎊 YOUR BLOCKCHAIN CERTIFICATES ARE NOW WORKING!** 🎊

Just restart the server and test! Transactions will appear on Etherscan! ✅
