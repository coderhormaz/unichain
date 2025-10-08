# 🚀 QUICK START - Deploy Blockchain Certificates NOW!

## ⚡ Fast Track (5 Minutes)

### Step 1: Check Your Setup (30 seconds)

```powershell
npm run check:setup
```

This will verify:
- ✅ All environment variables are set
- ✅ Wallet has Sepolia ETH
- ✅ Contract is deployed
- ✅ Network configuration is correct

---

### Step 2: Get Sepolia Test ETH (2 minutes)

**If check:setup says you need ETH:**

Visit: https://sepoliafaucet.com/

1. Paste your wallet address (from check:setup output)
2. Complete captcha
3. Click "Send Me ETH"
4. Wait ~1 minute for confirmation

**Your wallet address:**
```
Check output of: npm run check:setup
```

---

### Step 3: Compile Contract (30 seconds)

```powershell
npm run compile:contract
```

**Expected:**
```
✓ Compiled 1 Solidity file successfully
```

---

### Step 4: Deploy to Sepolia (1 minute)

```powershell
npm run deploy:sepolia
```

**Expected:**
```
✅ CertificateNFT deployed successfully!
📍 Contract Address: 0x1234567890abcdef...
```

**IMPORTANT:** Copy the contract address!

---

### Step 5: Update .env (30 seconds)

Open `.env` and update:

```env
NEXT_PUBLIC_CONTRACT_ADDRESS=0xYourNewContractAddressFromStep4
```

---

### Step 6: Start & Test (1 minute)

```powershell
npm run dev
```

Navigate to: **http://localhost:3000/admin/certificates**

1. Upload `test-students.xlsx` (or create one with names)
2. Click **"Mint X NFTs"**
3. Watch the magic happen! ✨

---

## 🎯 One-Command Test

After deployment, test everything:

```powershell
# Start dev server
npm run dev

# In another terminal, check setup
npm run check:setup
```

---

## ✅ Success Checklist

You'll know it's working when:

- [ ] `npm run check:setup` shows all ✅ green checks
- [ ] Contract address on Etherscan shows transactions
- [ ] Certificates page shows "Mint X NFTs" button (not "No Students")
- [ ] Progress bar animates during minting
- [ ] Success message appears: "🎉 Successfully minted X certificates!"
- [ ] Etherscan shows mint transactions
- [ ] IPFS gateway shows metadata JSON

---

## 🐛 Quick Fixes

### "Insufficient funds"
```powershell
# Get more test ETH from faucet
# Then try again
npm run deploy:sepolia
```

### "Contract not found"
```powershell
# Redeploy
npm run deploy:sepolia

# Update .env with new address
```

### "RPC error"
```env
# Try different RPC in .env
NEXT_PUBLIC_RPC_URL=https://rpc.ankr.com/eth_sepolia
```

---

## 📊 Expected Timeline

```
Check Setup:     30 seconds
Get Test ETH:    2 minutes (faucet time)
Compile:         30 seconds
Deploy:          1 minute
Update .env:     30 seconds
Start & Test:    1 minute
---------------------------------
TOTAL:           ~5-6 minutes
```

---

## 🎉 That's It!

Your blockchain certificate system is now **FULLY DEPLOYED** on Sepolia testnet!

### Quick Commands Reference:

```powershell
npm run check:setup        # Verify everything
npm run compile:contract   # Compile smart contract
npm run deploy:sepolia     # Deploy to Sepolia
npm run dev               # Start development server
```

### Important URLs:

- **Your App**: http://localhost:3000/admin/certificates
- **Sepolia Faucet**: https://sepoliafaucet.com/
- **Etherscan**: https://sepolia.etherscan.io/
- **IPFS Gateway**: https://gateway.lighthouse.storage/ipfs/

---

## 🚀 Next: Test Minting

1. Create Excel file with student names
2. Upload via UI
3. Click "Mint X NFTs"
4. Verify on Etherscan
5. Check IPFS metadata
6. View in Supabase database

**🎊 Congratulations! You're live on blockchain!** 🎊
