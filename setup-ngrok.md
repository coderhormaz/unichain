# Setup HTTPS for Camera Access

## Why do we need this?
Browsers require HTTPS for camera access when accessing from network devices (not localhost).
Since you're accessing from 192.168.0.103, you need HTTPS.

## Quick Setup with ngrok (Recommended - Free & Fast)

### Step 1: Install ngrok
1. Download from: https://ngrok.com/download
2. Extract ngrok.exe anywhere (e.g., Desktop or Downloads folder)
3. No installation needed - just run the exe!

### Step 2: Start ngrok tunnel
Open a NEW PowerShell/Command Prompt window and run:
```bash
# Navigate to where you extracted ngrok.exe
cd C:\path\to\where\you\extracted\ngrok

# Start the tunnel (make sure your Next.js server is running on port 3000)
.\ngrok http 3000
```

### Step 3: Get your HTTPS URL
After running the command above, ngrok will show:
```
Forwarding   https://abc123.ngrok.io -> http://localhost:3000
```

Copy that HTTPS URL (e.g., https://abc123.ngrok.io)

### Step 4: Access with HTTPS
Now from ANY device (phone, tablet, another computer):
- Go to: **https://abc123.ngrok.io/scan**
- Camera will work! ✅

## Alternative: Local Network HTTPS (More Complex)

If you don't want to use ngrok, you can setup local HTTPS:

### Option A: Use mkcert (Local SSL Certificate)
1. Install mkcert: `choco install mkcert` (requires Chocolatey)
2. Create certificates:
   ```bash
   mkcert -install
   mkcert localhost 192.168.0.101
   ```
3. Configure Next.js to use HTTPS (requires custom server)

### Option B: Simple Testing on Same Computer
Just use **http://localhost:3000/scan** on the computer running the server.
Camera works on localhost without HTTPS!

## Current Setup Status
- ✅ Server running on port 3000
- ✅ Accessible on local network (192.168.0.101:3000)
- ❌ Camera blocked because it's HTTP (not HTTPS)
- ✅ Fix: Use localhost OR ngrok HTTPS tunnel

## What's the easiest?
**For testing NOW:** Use `http://localhost:3000/scan` on the same computer

**For production/phones:** Use ngrok (2-minute setup, works perfectly)
