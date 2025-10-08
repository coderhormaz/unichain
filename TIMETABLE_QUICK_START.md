# 🎓 Timetable Generator - Quick Start Guide

## ✅ Setup Complete!

Your timetable generator is fully configured and ready to use with Supabase MCP integration.

## 🚀 Getting Started

### 1. Start Development Server
```bash
npm run dev
```

### 2. Access the Timetable System
Navigate to: **http://localhost:3000/admin/timetable**

## 📊 What's Already Set Up

### ✅ Database (via Supabase MCP)
- All 12 timetable tables created and configured
- RLS policies enabled for security
- Sample data populated:
  - 3 Departments (CSE, ECE, ME)
  - 4 Faculty members
  - 3 Subjects
  - 6 Classrooms
  - 7 Smart constraints

### ✅ Features Implemented
- **Data Setup Tab**: Add departments, faculties, subjects, classrooms
- **Configure Constraints Tab**: Manage scheduling rules and special slots
- **Generate Timetables Tab**: AI-powered timetable generation
- **View & Manage Tab**: Review, approve, and export timetables

## 🎯 How to Use

### Step 1: Review Existing Data
1. Go to **Data Setup** tab
2. You'll see existing departments, faculties, subjects, and classrooms
3. All sample data is already populated!

### Step 2: Add Your Own Data (Optional)
- **Add Department**: Enter name (e.g., "Information Technology") and code (e.g., "IT")
- **Add Faculty**: Name, email, department, max classes/day
- **Add Subject**: Name, code, classes per week, duration, assign faculty
- **Add Classroom**: Name, capacity, type (regular/lab), equipment

### Step 3: Configure Constraints
1. Go to **Configure Constraints** tab
2. Review the 7 pre-configured constraints:
   - ✅ No faculty double booking (HIGH priority)
   - ✅ No classroom overlap (HIGH priority)
   - ✅ Max classes per day (HIGH priority)
   - ✅ Lunch break enforcement (MEDIUM priority)
   - ✅ Minimize gaps (MEDIUM priority)
   - ✅ Balance faculty load (MEDIUM priority)
   - ⚪ Lab parallel batches (LOW priority, disabled)
3. Enable/disable as needed

### Step 4: Generate Timetable
1. Go to **Generate Timetables** tab
2. Select:
   - Department: "Computer Science & Engineering"
   - Semester: "Odd Semester 2024"
3. Choose optimization targets (all enabled by default)
4. Click **"Generate Timetable"** button
5. Wait for the algorithm to run (progress bar shows status)
6. Review multiple generated options with optimization scores

### Step 5: View & Manage
1. Go to **View & Manage** tab
2. See all generated timetables with:
   - Optimization score (higher is better)
   - Number of entries
   - Conflict count
3. Click **"View"** to see detailed schedule
4. Click **"Approve"** to finalize
5. Export to PDF/Excel for distribution

## 🔧 Smart Algorithm Features

### Constraint Satisfaction
- ✅ Ensures no faculty is double-booked
- ✅ Prevents classroom conflicts
- ✅ Respects maximum classes per day limits
- ✅ Enforces lunch breaks
- ✅ Considers faculty unavailability
- ✅ Handles lab requirements

### Optimization Goals
- **Minimize Gaps**: Reduces free periods for students
- **Balance Faculty Load**: Distributes classes evenly
- **Maximize Lab Utilization**: Efficient lab scheduling
- **Minimize Conflicts**: Resolves scheduling issues

### Multi-Option Generation
- Generates multiple timetable variations
- Scores each option (0-100)
- Lists conflicts for review
- Allows comparison before approval

## 📝 Sample Data Details

### Departments
| Code | Name |
|------|------|
| CSE | Computer Science & Engineering |
| ECE | Electronics & Communication |
| ME | Mechanical Engineering |

### Faculty Members
| Name | Email | Department | Max Classes/Day |
|------|-------|------------|-----------------|
| Dr. John Smith | john.smith@university.edu | CSE | 6 |
| Prof. Jane Doe | jane.doe@university.edu | CSE | 6 |
| Dr. Robert Brown | robert.brown@university.edu | CSE | 5 |
| Prof. Emily White | emily.white@university.edu | ECE | 6 |

### Subjects
| Code | Name | Classes/Week | Lab Required | Faculty |
|------|------|--------------|--------------|---------|
| CS201 | Data Structures | 4 | No | Dr. John Smith |
| CS202 | Database Systems | 4 | Yes | Prof. Jane Doe |
| CS203 | Operating Systems | 4 | No | Dr. Robert Brown |

### Classrooms
| Name | Type | Capacity | Equipment |
|------|------|----------|-----------|
| Room A101 | Regular | 60 | Projector, Whiteboard, AC |
| Room A102 | Regular | 60 | Projector, Whiteboard, AC |
| Room A103 | Regular | 60 | Projector, Whiteboard |
| Lab L201 | Lab | 30 | Computers, Projector, AC, Lab Equipment |
| Lab L202 | Lab | 30 | Computers, Projector, AC, Lab Equipment |
| Auditorium | Auditorium | 200 | Projector, Audio System, AC, Stage |

## 🐛 Troubleshooting

### "Duplicate key" Error
- **Cause**: Trying to add a department/faculty/subject/classroom that already exists
- **Solution**: Check existing records in the list before adding new ones
- **The system now shows**: "This record already exists. Please use a different identifier."

### Generation Fails
- **Check**: At least 1 department, 2+ faculty, 3+ subjects, 3+ classrooms
- **Check**: Constraints aren't too restrictive
- **Check**: Faculty availability settings
- **Check**: Browser console for detailed logs

### No Data Showing
- **Solution**: Refresh the page
- **Check**: Supabase connection in browser console
- **Verify**: User is authenticated (logged into admin panel)

### RLS Policy Errors
- **Fixed**: All RLS policies are now properly configured
- **Access**: Public read, authenticated write for all timetable tables

## 🎉 You're All Set!

The timetable generator is fully operational with:
- ✅ Database schema created
- ✅ Sample data populated
- ✅ RLS policies configured
- ✅ Smart constraints enabled
- ✅ Error handling improved
- ✅ Supabase MCP integration working

**Next Step**: Start the dev server and access `/admin/timetable` to begin!

## 💡 Pro Tips

1. **Start Small**: Use the sample data first to understand the system
2. **Review Constraints**: Adjust priorities based on your institution's needs
3. **Multiple Options**: Always review 2-3 generated options before approving
4. **Check Conflicts**: Even small conflicts are highlighted for review
5. **Export Often**: Download approved timetables for offline distribution

## 📚 File Structure

```
src/
├── lib/
│   ├── timetable-generator.ts      # Core generation algorithm
│   ├── timetable-service.ts        # Supabase integration
│   └── supabase.ts                 # Database client
├── types/
│   └── timetable.ts                # TypeScript interfaces
├── components/timetable/
│   ├── SetupForms.tsx              # Data entry forms
│   └── TabComponents.tsx           # Main UI tabs
└── app/admin/timetable/
    └── page.tsx                    # Main page component

database/
└── timetable_schema.sql            # Complete database schema
```

Happy scheduling! 🎓✨
