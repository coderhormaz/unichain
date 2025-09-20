// Timetable Generation Engine

import { 
  Department, 
  Faculty, 
  Subject, 
  Classroom, 
  TimeSlot, 
  Constraint, 
  SpecialSlot,
  Timetable, 
  TimetableEntry, 
  TimetableConflict,
  GenerationConfig,
  OptimizationTarget
} from '@/types/timetable';

export class TimetableGenerator {
  private config: GenerationConfig;
  private departments: Department[];
  private faculties: Faculty[];
  private subjects: Subject[];
  private classrooms: Classroom[];
  private timeSlots: TimeSlot[];
  private constraints: Constraint[];
  private specialSlots: SpecialSlot[];

  constructor(config: GenerationConfig) {
    this.config = config;
    this.departments = [];
    this.faculties = [];
    this.subjects = [];
    this.classrooms = [];
    this.timeSlots = config.timeSlots;
    this.constraints = config.constraints;
    this.specialSlots = config.specialSlots;
  }

  // Load data from database
  async loadData(): Promise<void> {
    // In a real implementation, this would fetch from Supabase
    // For now, we'll use mock data
    this.departments = [
      {
        id: 'dept-1',
        name: 'Computer Science & Engineering',
        code: 'CSE',
        classes: [],
        createdAt: new Date(),
        updatedAt: new Date()
      }
    ];

    this.faculties = [
      {
        id: 'faculty-1',
        name: 'Dr. John Smith',
        email: 'john.smith@university.edu',
        department: 'CSE',
        maxClassesPerDay: 6,
        avgLeavesPerMonth: 2,
        subjects: ['subject-1', 'subject-2'],
        unavailableSlots: [],
        createdAt: new Date(),
        updatedAt: new Date()
      }
    ];

    this.subjects = [
      {
        id: 'subject-1',
        name: 'Data Structures',
        code: 'CS201',
        classesPerWeek: 4,
        maxPerDay: 2,
        duration: 60,
        requiresLab: false,
        facultyId: 'faculty-1',
        classIds: ['class-1'],
        createdAt: new Date(),
        updatedAt: new Date()
      }
    ];

    this.classrooms = [
      {
        id: 'room-1',
        name: 'Room A101',
        capacity: 60,
        type: 'regular',
        equipment: ['Projector', 'Whiteboard'],
        unavailableSlots: [],
        createdAt: new Date(),
        updatedAt: new Date()
      }
    ];
  }

  // Main generation method
  async generateTimetable(): Promise<Timetable[]> {
    await this.loadData();
    
    const options: Timetable[] = [];
    
    // Generate multiple timetable options
    for (let i = 0; i < 2; i++) {
      const timetable = await this.generateSingleTimetable(i);
      if (timetable) {
        options.push(timetable);
      }
    }
    
    // Sort by optimization score
    options.sort((a, b) => b.optimizationScore - a.optimizationScore);
    
    return options;
  }

  // Generate a single timetable option
  private async generateSingleTimetable(optionIndex: number): Promise<Timetable | null> {
    const entries: TimetableEntry[] = [];
    const conflicts: TimetableConflict[] = [];
    
    // Create timetable grid
    const grid = this.initializeGrid();
    
    // Place special slots first
    this.placeSpecialSlots(grid, entries);
    
    // Place subjects using constraint satisfaction
    const success = this.placeSubjects(grid, entries, conflicts);
    
    if (!success) {
      return null;
    }
    
    // Calculate optimization score
    const score = this.calculateOptimizationScore(entries);
    
    const timetable: Timetable = {
      id: `timetable-${Date.now()}-${optionIndex}`,
      name: `Generated Option ${optionIndex + 1}`,
      departmentId: this.config.departmentId,
      semester: this.config.semester,
      academicYear: this.config.academicYear,
      entries,
      isApproved: false,
      isLocked: false,
      optimizationScore: score,
      conflicts,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    
    return timetable;
  }

  // Initialize empty timetable grid
  private initializeGrid(): boolean[][][] {
    const days = this.config.workingDays.length;
    const periods = this.timeSlots.length / days;
    const rooms = this.classrooms.length;
    
    // [day][period][room] = isOccupied
    return Array(days).fill(null).map(() => 
      Array(periods).fill(null).map(() => 
        Array(rooms).fill(false)
      )
    );
  }

  // Place special slots (lunch, assembly, etc.)
  private placeSpecialSlots(grid: boolean[][][], entries: TimetableEntry[]): void {
    this.specialSlots.forEach(specialSlot => {
      if (specialSlot.isFixed) {
        const dayIndex = this.config.workingDays.indexOf(specialSlot.timeSlot.day);
        const periodIndex = this.timeSlots.findIndex(slot => 
          slot.startTime === specialSlot.timeSlot.startTime
        );
        
        if (dayIndex >= 0 && periodIndex >= 0) {
          // Mark affected classrooms as occupied
          specialSlot.affectedClasses.forEach(classId => {
            const roomIndex = this.findAvailableRoom(dayIndex, periodIndex, grid);
            if (roomIndex >= 0) {
              grid[dayIndex][periodIndex][roomIndex] = true;
              
              const entry: TimetableEntry = {
                id: `entry-${Date.now()}-${Math.random()}`,
                timeSlot: specialSlot.timeSlot,
                subjectId: '',
                facultyId: specialSlot.facultyRequired || '',
                classroomId: this.classrooms[roomIndex].id,
                classId: classId,
                isSpecialSlot: true,
                specialSlotId: specialSlot.id
              };
              
              entries.push(entry);
            }
          });
        }
      }
    });
  }

  // Main subject placement algorithm using constraint satisfaction
  private placeSubjects(
    grid: boolean[][][], 
    entries: TimetableEntry[], 
    conflicts: TimetableConflict[]
  ): boolean {
    const subjectPlacements: Map<string, number> = new Map();
    
    // Initialize placement counters
    this.subjects.forEach(subject => {
      subjectPlacements.set(subject.id, 0);
    });
    
    // Sort subjects by priority (higher classes per week first)
    const sortedSubjects = [...this.subjects].sort((a, b) => b.classesPerWeek - a.classesPerWeek);
    
    // Try to place each subject
    for (const subject of sortedSubjects) {
      const requiredPlacements = subject.classesPerWeek;
      let placedCount = 0;
      
      // Try to place required number of classes for this subject
      for (let attempt = 0; attempt < requiredPlacements * 10 && placedCount < requiredPlacements; attempt++) {
        const placement = this.findBestPlacement(subject, grid, entries);
        
        if (placement) {
          const { dayIndex, periodIndex, roomIndex } = placement;
          
          // Check daily limit
          const dailyCount = this.getDailySubjectCount(subject.id, dayIndex, entries);
          if (dailyCount >= subject.maxPerDay) {
            continue;
          }
          
          // Mark slot as occupied
          grid[dayIndex][periodIndex][roomIndex] = true;
          
          // Create entry
          const entry: TimetableEntry = {
            id: `entry-${Date.now()}-${Math.random()}`,
            timeSlot: this.timeSlots[dayIndex * (this.timeSlots.length / this.config.workingDays.length) + periodIndex],
            subjectId: subject.id,
            facultyId: subject.facultyId,
            classroomId: this.classrooms[roomIndex].id,
            classId: subject.classIds[0], // Simplified for demo
            isSpecialSlot: false
          };
          
          entries.push(entry);
          placedCount++;
        }
      }
      
      // Check if we placed enough classes
      if (placedCount < requiredPlacements) {
        conflicts.push({
          id: `conflict-${Date.now()}-${Math.random()}`,
          type: 'constraint_violation',
          description: `Could not place all required classes for ${subject.name}. Required: ${requiredPlacements}, Placed: ${placedCount}`,
          severity: 'critical',
          affectedEntries: [],
          suggestedFix: 'Increase available time slots or reduce subject requirements'
        });
      }
    }
    
    return conflicts.filter(c => c.severity === 'critical').length === 0;
  }

  // Find best placement for a subject
  private findBestPlacement(
    subject: Subject, 
    grid: boolean[][][], 
    entries: TimetableEntry[]
  ): { dayIndex: number, periodIndex: number, roomIndex: number } | null {
    const days = this.config.workingDays.length;
    const periodsPerDay = this.timeSlots.length / days;
    
    // Try each time slot
    for (let dayIndex = 0; dayIndex < days; dayIndex++) {
      for (let periodIndex = 0; periodIndex < periodsPerDay; periodIndex++) {
        // Check faculty availability
        if (!this.isFacultyAvailable(subject.facultyId, dayIndex, periodIndex, entries)) {
          continue;
        }
        
        // Find available room
        const roomIndex = this.findAvailableRoom(dayIndex, periodIndex, grid, subject.requiresLab);
        
        if (roomIndex >= 0) {
          return { dayIndex, periodIndex, roomIndex };
        }
      }
    }
    
    return null;
  }

  // Check if faculty is available at given time
  private isFacultyAvailable(
    facultyId: string, 
    dayIndex: number, 
    periodIndex: number, 
    entries: TimetableEntry[]
  ): boolean {
    const faculty = this.faculties.find(f => f.id === facultyId);
    if (!faculty) return false;
    
    // Check daily limit
    const dailyClasses = entries.filter(entry => 
      entry.facultyId === facultyId && 
      this.getDayIndex(entry.timeSlot.day) === dayIndex
    ).length;
    
    if (dailyClasses >= faculty.maxClassesPerDay) {
      return false;
    }
    
    // Check for conflicts
    const hasConflict = entries.some(entry => 
      entry.facultyId === facultyId &&
      this.getDayIndex(entry.timeSlot.day) === dayIndex &&
      this.getPeriodIndex(entry.timeSlot) === periodIndex
    );
    
    return !hasConflict;
  }

  // Find available room
  private findAvailableRoom(
    dayIndex: number, 
    periodIndex: number, 
    grid: boolean[][][], 
    requiresLab: boolean = false
  ): number {
    for (let roomIndex = 0; roomIndex < this.classrooms.length; roomIndex++) {
      const room = this.classrooms[roomIndex];
      
      // Check room type requirement
      if (requiresLab && room.type !== 'lab') {
        continue;
      }
      
      // Check availability
      if (!grid[dayIndex][periodIndex][roomIndex]) {
        return roomIndex;
      }
    }
    
    return -1;
  }

  // Get daily subject count
  private getDailySubjectCount(subjectId: string, dayIndex: number, entries: TimetableEntry[]): number {
    return entries.filter(entry => 
      entry.subjectId === subjectId && 
      this.getDayIndex(entry.timeSlot.day) === dayIndex
    ).length;
  }

  // Helper methods
  private getDayIndex(day: string): number {
    return this.config.workingDays.indexOf(day);
  }

  private getPeriodIndex(timeSlot: TimeSlot): number {
    return this.timeSlots.findIndex(slot => 
      slot.startTime === timeSlot.startTime && slot.day === timeSlot.day
    );
  }

  // Calculate optimization score
  private calculateOptimizationScore(entries: TimetableEntry[]): number {
    let score = 100;
    
    // Apply optimization targets
    this.config.optimizationTargets.forEach(target => {
      const targetScore = this.calculateTargetScore(target, entries);
      score = (score * (1 - target.weight)) + (targetScore * target.weight);
    });
    
    return Math.round(score * 100) / 100;
  }

  private calculateTargetScore(target: OptimizationTarget, entries: TimetableEntry[]): number {
    switch (target.type) {
      case 'minimize_gaps':
        return this.calculateGapScore(entries);
      case 'balance_faculty_load':
        return this.calculateFacultyLoadScore(entries);
      case 'maximize_lab_utilization':
        return this.calculateLabUtilizationScore(entries);
      case 'minimize_conflicts':
        return this.calculateConflictScore(entries);
      default:
        return 100;
    }
  }

  private calculateGapScore(entries: TimetableEntry[]): number {
    // Implementation for gap minimization scoring
    // Higher score = fewer gaps
    return 85; // Placeholder
  }

  private calculateFacultyLoadScore(entries: TimetableEntry[]): number {
    // Implementation for faculty load balancing scoring
    // Higher score = more balanced load
    return 90; // Placeholder
  }

  private calculateLabUtilizationScore(entries: TimetableEntry[]): number {
    // Implementation for lab utilization scoring
    // Higher score = better lab utilization
    return 80; // Placeholder
  }

  private calculateConflictScore(entries: TimetableEntry[]): number {
    // Implementation for conflict minimization scoring
    // Higher score = fewer conflicts
    return 95; // Placeholder
  }
}

// Export utility functions
export const createGenerationConfig = (
  departmentId: string,
  semester: string,
  academicYear: string
): GenerationConfig => {
  return {
    departmentId,
    semester,
    academicYear,
    workingDays: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'],
    timeSlots: [
      { id: '1', day: 'monday', startTime: '08:00', endTime: '09:00', period: 1 },
      { id: '2', day: 'monday', startTime: '09:00', endTime: '10:00', period: 2 },
      { id: '3', day: 'monday', startTime: '10:00', endTime: '11:00', period: 3 },
      { id: '4', day: 'monday', startTime: '11:00', endTime: '12:00', period: 4 },
      { id: '5', day: 'monday', startTime: '13:00', endTime: '14:00', period: 5 },
      { id: '6', day: 'monday', startTime: '14:00', endTime: '15:00', period: 6 },
      // Repeat for other days...
    ],
    constraints: [],
    specialSlots: [],
    maxIterations: 1000,
    optimizationTargets: [
      { type: 'minimize_gaps', weight: 0.3, priority: 1 },
      { type: 'balance_faculty_load', weight: 0.3, priority: 2 },
      { type: 'minimize_conflicts', weight: 0.4, priority: 3 }
    ]
  };
};

export default TimetableGenerator;