# Attendance System Documentation

## Overview
A complete QR code-based attendance system with real-time tracking, reports, and CSV export functionality powered by Supabase.

## Features
✅ **QR Code Generation** - Create time-limited QR codes for classes, events, and sessions
✅ **QR Code Scanning** - Students scan QR codes to mark attendance
✅ **Real-time Tracking** - Live attendance monitoring with status (Present/Late/Absent)
✅ **Attendance Reports** - Comprehensive analytics by session and student
✅ **CSV Export** - Export attendance data for external analysis
✅ **Supabase Integration** - All data stored securely in Supabase database

## Database Schema

### Tables Created
1. **attendance_sessions** - Stores QR code sessions
   - `id` (UUID, Primary Key)
   - `session_type` (class/event/session)
   - `title`, `class_name`, `subject`, `venue`
   - `start_time`, `end_time`, `valid_until`
   - `is_active`, `qr_code_data`
   - `created_by` (references auth.users)

2. **attendance_records** - Stores attendance marks
   - `id` (UUID, Primary Key)
   - `session_id` (references attendance_sessions)
   - `student_id`, `student_name`, `student_email`
   - `status` (present/late/absent)
   - `marked_at`

## How to Use

### 1. Generate QR Code (Teacher/Admin)
1. Navigate to **Admin Dashboard → Attendance → Generate QR**
2. Click "Create Session" button
3. Fill in the form:
   - **Session Type**: Class, Event, or Session
   - **Title**: Name of the session
   - **Class** (for classes): e.g., CS-A, ME-B
   - **Subject** (for classes): Subject name
   - **Venue**: Room/Location
   - **Start Time**: When the session begins
   - **Duration**: 60/90/120/180 minutes
4. Click "Generate QR Code"
5. The QR code will be displayed and can be:
   - **Projected** on screen for students
   - **Downloaded** as PNG image
   - **Printed** for physical distribution

### 2. Scan QR Code (Students)
1. Navigate to **Attendance → Scan QR**
2. Enter student information:
   - **Student ID**: Your unique student ID
   - **Full Name**: Your complete name
   - **Email**: Your email address (optional)
3. Click "Start Scanning"
4. Allow camera permissions when prompted
5. Point your camera at the QR code
6. Attendance will be automatically marked with status:
   - ✅ **Present**: Scanned within 10 minutes of start time
   - ⏰ **Late**: Scanned after 10 minutes
   - ❌ **Absent**: Not scanned (manual entry)

### 3. View Reports (Teacher/Admin)
Navigate to **Attendance → Reports** and select:

#### Overview Tab
- Total sessions conducted
- Total present/late counts
- Overall attendance rate
- Visual statistics

#### Sessions Tab
- List of all sessions with attendance details
- Present/Late/Absent breakdown per session
- Attendance rate per session
- **Export to CSV** button for session data

#### Students Tab
- List of all students with attendance records
- Individual attendance statistics
- Student-wise attendance rate
- **Export to CSV** button for student data

### 4. Export Data
Click the **"Export CSV"** button on any report to download:
- **Session Reports**: session_attendance_report_YYYY-MM-DD.csv
- **Student Reports**: student_attendance_report_YYYY-MM-DD.csv

CSV files include all relevant data and can be opened in Excel/Google Sheets.

## Features Explained

### Time-Limited QR Codes
- QR codes automatically expire after the session end time + 10 minutes
- Prevents fraudulent attendance marking
- Status automatically updated (Active/Expired)

### Attendance Status Logic
```
if scanned_time <= start_time + 10 minutes:
    status = "Present"
else:
    status = "Late"
```

### Security
- Row Level Security (RLS) enabled on all tables
- Only authenticated users can access the system
- Users can only update their own sessions

### Real-time Updates
- Expired sessions are automatically deactivated
- Checks run every 60 seconds
- No manual intervention required

## API Functions Available

### Session Management
- `createAttendanceSession()` - Create new session
- `getActiveSessions()` - Get active sessions
- `getAllSessions()` - Get all sessions
- `updateSession()` - Update session details

### Attendance Recording
- `markAttendance()` - Mark student attendance
- `getAttendanceBySession()` - Get records by session
- `getAttendanceByStudent()` - Get records by student
- `checkAttendanceExists()` - Check if already marked

### Reports & Analytics
- `getAttendanceStats()` - Get overall statistics
- `getSessionReports()` - Get session-wise reports
- `getStudentReports()` - Get student-wise reports
- `exportToCSV()` - Export data to CSV

## Troubleshooting

### QR Scanner Not Working
1. Check camera permissions in browser settings
2. Ensure you're using HTTPS (not HTTP)
3. Try a different browser (Chrome/Firefox recommended)
4. Reload the page and try again
5. Clear browser cache

### QR Code Not Generating
1. Ensure all required fields are filled
2. Check if you're logged in
3. Verify Supabase connection
4. Check browser console for errors

### Attendance Not Saving
1. Verify student information is entered
2. Check QR code is not expired
3. Ensure you haven't already marked attendance
4. Check internet connection

### Text Not Visible in Input Fields
- Text is now set to black (`text-gray-900`)
- Background is white (`bg-white`)
- If still not visible, check browser zoom level

## Best Practices

1. **Generate QR codes 5-10 minutes before class starts**
2. **Display QR code prominently for easy scanning**
3. **Set appropriate session duration** (usually class duration)
4. **Export reports weekly** for record keeping
5. **Review late arrivals** to identify patterns
6. **Back up data regularly** from Supabase dashboard

## Support

For issues or questions:
1. Check this documentation first
2. Review browser console for error messages
3. Verify Supabase connection status
4. Contact system administrator

## Updates & Maintenance

- Database migrations are applied automatically
- QR scanner library updates automatically
- No manual database management required
- Regular backups recommended

---

**Version**: 1.0.0  
**Last Updated**: October 2, 2025  
**Database**: Supabase PostgreSQL  
**Framework**: Next.js 15 with TypeScript
