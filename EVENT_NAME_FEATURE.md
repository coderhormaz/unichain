# 📝 Event Name Feature - ADDED!

## Overview
Added **custom event name input field** so you can specify the exact name of your event when generating certificates or minting NFTs.

## What Was Added

### New Input Field: "Event Name"
**Location:** Below "Certificate Type" selector in Upload Data card

**Features:**
- ✅ Text input with placeholder examples
- ✅ Required field (marked with red asterisk *)
- ✅ Validation before minting
- ✅ Shows preview of entered name
- ✅ Used in certificate descriptions

## How It Works

### 1. Input Field
```
Certificate Type
[🎯 Event Participation ▼]

Event Name *
[Tech Conference 2025                    ]
Event: Tech Conference 2025
```

### 2. Certificate Type + Event Name Combination
The system now uses BOTH fields:

**Certificate Type:** Determines the template/description style
**Event Name:** Specific name of your event

**Examples:**

| Certificate Type | Event Name | Result |
|-----------------|------------|--------|
| Event Participation | "Tech Conference 2025" | Certificate of participation for Tech Conference 2025 |
| Achievement Award | "Hackathon Winner 2025" | Achievement Award for Hackathon Winner 2025 |
| Workshop Completion | "AI & ML Workshop" | Certificate for completing AI & ML Workshop |

### 3. Dynamic Descriptions
The certificate descriptions now include your custom event name:

**Event Participation:**
```
"Certificate of participation awarded to {student} 
for attending and participating in {your event name}"
```

**Achievement Award:**
```
"Certificate of achievement awarded to {student} 
for outstanding performance in {your event name}"
```

**Workshop Completion:**
```
"Certificate awarded to {student} 
for successfully completing {your event name}"
```

## Validation

### Required Field
- ❌ Cannot mint NFTs without event name
- ✅ Shows alert: "Please enter an event name!"

### Confirmation Dialog
Before minting, shows:
```
Mint 5 "Event Participation" certificates on blockchain?

Event Name: Tech Conference 2025
This will create NFTs for all students.

[Cancel] [OK]
```

## UI Examples

### Before (Old):
```
┌─────────────────────────────────────┐
│ Certificate Type                    │
│ [🎯 Event Participation ▼]          │
│                                     │
│ [Upload Excel File]                 │
└─────────────────────────────────────┘
```

### After (New):
```
┌─────────────────────────────────────┐
│ Certificate Type                    │
│ [🎯 Event Participation ▼]          │
│ Selected: Event Participation       │
│                                     │
│ Event Name *                        │
│ [Tech Conference 2025           ]   │
│ Event: Tech Conference 2025         │
│                                     │
│ [Upload Excel File]                 │
└─────────────────────────────────────┘
```

## Placeholder Examples

The input field shows helpful placeholder text:
```
"e.g., Tech Conference 2025, AI Workshop, Hackathon 2025"
```

## Use Cases

### Use Case 1: Multiple Events
```
Event 1:
- Type: Event Participation
- Name: "Annual Tech Summit 2025"

Event 2:
- Type: Workshop Completion
- Name: "Blockchain Development Workshop"

Event 3:
- Type: Achievement Award
- Name: "Best Innovation Award - Hackathon 2025"
```

### Use Case 2: Same Type, Different Events
```
All "Event Participation" but different events:
- "AI Conference Day 1"
- "AI Conference Day 2"
- "AI Conference Day 3"
```

### Use Case 3: Specific Event Tracking
```
Type: Workshop Completion
Names:
- "Introduction to React - Session 1"
- "Advanced React Hooks - Session 2"
- "React Performance - Session 3"
```

## Integration with NFT Metadata

The event name is now included in the NFT metadata:

### Metadata Structure:
```json
{
  "name": "Tech Conference 2025 - John Doe",
  "description": "Certificate of participation awarded to John Doe 
                  for attending and participating in Tech Conference 2025",
  "attributes": [
    {
      "trait_type": "Event Name",
      "value": "Tech Conference 2025"
    },
    {
      "trait_type": "Certificate Type",
      "value": "Event Certificate"
    },
    // ... other attributes
  ]
}
```

### On Blockchain Explorers:
- **Token Name:** Shows event name
- **Description:** Includes event name
- **Attributes:** Event name as separate trait

## Workflow

### Complete Flow:
```
1. Select Certificate Type
   ↓
2. Enter Event Name (required)
   ↓
3. Upload Excel with student names
   ↓
4. (Optional) Edit student list
   ↓
5. Click "Mint X NFTs"
   ↓
6. Confirmation shows both type and name
   ↓
7. NFTs minted with custom event name
```

## Benefits

### ✅ Before This Feature:
- Generic event names ("Certificate of Excellence")
- No way to distinguish between different events
- Same description for all certificates

### ✅ After This Feature:
- ✨ Custom event names for each batch
- ✨ Unique descriptions per event
- ✨ Better tracking and organization
- ✨ More meaningful NFT metadata
- ✨ Professional certificate names

## Technical Details

### State Variable:
```typescript
const [eventName, setEventName] = useState<string>('')
```

### Validation:
```typescript
if (!eventName.trim()) {
  alert('Please enter an event name!')
  return
}
```

### Used In:
- Certificate metadata generation
- NFT minting confirmation dialog
- Description text for each certificate type
- Blockchain metadata

## Best Practices

### ✅ Good Event Names:
- "Tech Conference 2025"
- "AI & Machine Learning Workshop"
- "Hackathon Winner - Spring 2025"
- "Introduction to Blockchain Development"
- "Annual Student Achievement Awards"

### ❌ Avoid:
- Empty/blank names
- Only special characters
- Too generic: "Event 1", "Test"
- Too long (keep under 100 characters)

## Error Handling

### If Event Name is Empty:
```
Alert: "Please enter an event name!"
Minting stops
User must fill in event name
```

### If User Tries to Skip:
```
Validation prevents minting
Focus returns to event name field
Red asterisk indicates required
```

## Examples of Generated Certificates

### Example 1: Tech Conference
```
Certificate Type: Event Participation
Event Name: "Global Tech Summit 2025"

Result:
"Certificate of participation awarded to Sarah Johnson 
for attending and participating in Global Tech Summit 2025"
```

### Example 2: Achievement
```
Certificate Type: Achievement Award  
Event Name: "Innovation Challenge Winner"

Result:
"Certificate of achievement awarded to Mike Chen 
for outstanding performance in Innovation Challenge Winner"
```

### Example 3: Workshop
```
Certificate Type: Workshop Completion
Event Name: "Advanced Python Programming"

Result:
"Certificate awarded to Emily Davis 
for successfully completing Advanced Python Programming"
```

## Future Enhancements

**Possible additions:**
1. Event date picker
2. Event location field
3. Event organizer name
4. Event description (longer text)
5. Save event templates
6. Auto-complete from previous events
7. Event categories/tags
8. Multi-language event names

## Files Modified

**Updated:** `src/app/admin/certificates/page.tsx`

**Changes:**
1. Added `eventName` state variable
2. Added event name input field in UI
3. Added validation before minting
4. Updated confirmation dialog
5. Modified certificate descriptions
6. Integrated with NFT metadata

**Lines Changed:** ~40 lines modified/added

## Quick Reference

### Location:
**Path:** Admin → Certificates → Upload Data Card
**Position:** Between "Certificate Type" and "Upload Excel File"

### Required:
**Yes** - Must be filled before minting NFTs

### Format:
**Type:** Text input (any string)
**Max Length:** No limit (but keep reasonable)
**Validation:** Must not be empty/whitespace

### Used For:
- NFT metadata (name and description)
- Certificate descriptions
- Confirmation dialog
- Blockchain attributes

---

## Summary

✅ **Added custom event name input field**
✅ **Required before minting NFTs**
✅ **Integrated into all certificate descriptions**
✅ **Shown in confirmation dialog**
✅ **Included in NFT metadata**

**Result:** Each batch of certificates can now have a unique, meaningful event name that appears in the NFT metadata and descriptions!

---

**Status:** ✅ **COMPLETE**
**Last Updated:** January 8, 2025
**Ready to Use:** Restart server and test!
