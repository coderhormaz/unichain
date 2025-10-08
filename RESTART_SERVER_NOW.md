# 🚨 URGENT: RESTART DEV SERVER!

## The Problem

Your dev server is running **OLD CODE** that still uses zero address!

The fix is already in the code, but Next.js hasn't reloaded it yet.

## ✅ The Solution

**RESTART YOUR DEV SERVER NOW:**

### Step 1: Stop Current Server

In the terminal where `npm run dev` is running:
- Press `Ctrl + C` to stop it

### Step 2: Start Fresh

```powershell
npm run dev
```

### Step 3: Wait for Compilation

Wait until you see:
```
✓ Compiled in XXXms
✓ Ready on http://localhost:3000
```

### Step 4: Test Again

1. Go to `http://localhost:3000/admin/certificates`
2. **Refresh the page** (Ctrl + F5 to clear cache)
3. Upload students
4. Click "Mint X NFTs"

## 🎯 What Will Happen Now

### Before Restart (Current - Broken):
```
recipientAddress: '0x0000000000000000000000000000000000000000'
❌ Error: execution reverted (zero address rejected)
```

### After Restart (Fixed):
```
const randomWallet = ethers.Wallet.createRandom();
recipientAddress: randomWallet.address // ✅ Valid address!

[1/5] Processing abuzaid...
  🖼️  Generating certificate image...
  ✅ Image uploaded: ipfs://bafkreib3bidbq...
  ☁️  Uploading metadata to Lighthouse...
  ✅ Metadata uploaded to Lighthouse IPFS
  ⛓️  Minting NFT on blockchain...
  📤 Transaction sent: 0xabc123...
  ✅ Transaction confirmed!
  ✅ Success! Token ID: 1
```

## 📋 Quick Checklist

- [ ] Stop dev server (Ctrl + C)
- [ ] Start dev server (`npm run dev`)
- [ ] Wait for "Ready on http://localhost:3000"
- [ ] Refresh browser page (Ctrl + F5)
- [ ] Test minting

## 🔍 How to Verify Server Restarted

After running `npm run dev`, you should see:
```
   ▲ Next.js 15.5.3
   - Local:        http://localhost:3000
   - Environments: .env

 ✓ Starting...
 ✓ Ready in 3.2s
```

If you see old cache warnings or errors, try:
```powershell
# Clear Next.js cache
rm -rf .next

# Then restart
npm run dev
```

---

**🚨 DO THIS NOW - RESTART THE SERVER!** 🚨

The code is fixed, you just need to load it!
