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

import { timetableService } from './timetable-service';

export class TimetableGenerator {
  private config: GenerationConfig;
  private departments: Department[];
  private faculties: Faculty[];
  private subjects: Subject[];
  private classrooms: Classroom[];
  private timeSlots: TimeSlot[];
  private constraints: Constraint[];
  private specialSlots: SpecialSlot[];
  private service: typeof timetableService;

  constructor(config: GenerationConfig) {
    this.config = config;
    this.departments = [];
    this.faculties = [];
    this.subjects = [];
    this.classrooms = [];
    this.timeSlots = config.timeSlots;
    this.constraints = config.constraints;
    this.specialSlots = config.specialSlots;
    this.service = timetableService;
  }

  // Load data from database
  async loadData(): Promise<void> {
    try {
      // Fetch departments
      this.departments = await this.service.getDepartments();
      
      // Fetch faculties
      this.faculties = await this.service.getFaculties();
      
      // Fetch subjects
      this.subjects = await this.service.getSubjects();
      
      // Fetch classrooms
      this.classrooms = await this.service.getClassrooms();
      
      // Fetch constraints if not provided in config
      if (this.constraints.length === 0) {
        this.constraints = await this.service.getConstraints();
      }
      
      // Fetch special slots
      this.specialSlots = await this.service.getSpecialSlots();
      
      console.log('Loaded data:', {
        departments: this.departments.length,
        faculties: this.faculties.length,
        subjects: this.subjects.length,
        classrooms: this.classrooms.length,
        constraints: this.constraints.length,
        specialSlots: this.specialSlots.length
      });
      
      // Validate minimum required data
      if (this.subjects.length === 0) {
        throw new Error('No subjects found. Please add subjects in the Data Setup tab.');
      }
      if (this.faculties.length === 0) {
        throw new Error('No faculties found. Please add faculty members in the Data Setup tab.');
      }
      if (this.classrooms.length === 0) {
        throw new Error('No classrooms found. Please add classrooms in the Data Setup tab.');
      }
    } catch (error) {
      console.error('Error loading data:', error);
      throw error;
    }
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
    
    try {
      // Create timetable grid
      const grid = this.initializeGrid();
      
      console.log('Grid initialized:', {
        days: this.config.workingDays.length,
        periodsPerDay: this.timeSlots.length / this.config.workingDays.length,
        rooms: this.classrooms.length
      });
      
      // Place special slots first
      this.placeSpecialSlots(grid, entries);
      
      // Place subjects using constraint satisfaction
      const success = this.placeSubjects(grid, entries, conflicts);
      
      console.log('Subject placement result:', {
        success,
        entriesCreated: entries.length,
        conflicts: conflicts.length,
        criticalConflicts: conflicts.filter(c => c.severity === 'critical').length
      });
      
      if (!success) {
        console.warn('Failed to place all subjects:', conflicts);
        // Return partial timetable with conflicts instead of null
        // This allows user to see what was generated
      }
    } catch (error) {
      console.error('Error generating timetable:', error);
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
    const totalSlots = this.timeSlots.length;
    const rooms = this.classrooms.length;
    
    // Validate data
    if (days <= 0 || totalSlots <= 0 || rooms <= 0) {
      throw new Error(`Invalid grid dimensions: days=${days}, timeSlots=${totalSlots}, rooms=${rooms}`);
    }
    
    const periods = Math.floor(totalSlots / days);
    
    if (periods <= 0) {
      throw new Error(`Invalid periods calculation: ${totalSlots} slots / ${days} days = ${periods}`);
    }
    
    console.log(`Grid initialized: ${days} days × ${periods} periods × ${rooms} rooms`);
    
    // [day][period][room] = isOccupied
    return Array(days).fill(null).map(() => 
      Array(periods).fill(null).map(() => 
        Array(rooms).fill(false)
      )
    );
  }
  
  // Get time slot for given day and period
  private getTimeSlot(dayIndex: number, periodIndex: number): TimeSlot | null {
    const day = this.config.workingDays[dayIndex];
    const periodsPerDay = this.timeSlots.length / this.config.workingDays.length;
    
    // Find the time slot that matches this day and period
    const slotsForDay = this.timeSlots.filter(slot => slot.day === day);
    if (periodIndex >= 0 && periodIndex < slotsForDay.length) {
      return slotsForDay[periodIndex];
    }
    
    return null;
  }

  // Place special slots (lunch, assembly, etc.)
  private placeSpecialSlots(grid: boolean[][][], entries: TimetableEntry[]): void {
    console.log(`Placing ${this.specialSlots.length} special slots`);
    
    this.specialSlots.forEach(specialSlot => {
      if (specialSlot.isFixed) {
        const dayIndex = this.config.workingDays.indexOf(specialSlot.timeSlot.day);
        
        // Find the correct period index within the day
        const slotsForDay = this.timeSlots.filter(slot => slot.day === specialSlot.timeSlot.day);
        const periodIndex = slotsForDay.findIndex(slot => 
          slot.startTime === specialSlot.timeSlot.startTime
        );
        
        if (dayIndex >= 0 && periodIndex >= 0) {
          console.log(`Placing special slot "${specialSlot.name}" on ${specialSlot.timeSlot.day} period ${periodIndex}`);
          
          // Mark affected classrooms as occupied
          if (specialSlot.affectedClasses && specialSlot.affectedClasses.length > 0) {
            specialSlot.affectedClasses.forEach(classId => {
              const roomIndex = this.findAvailableRoom(dayIndex, periodIndex, grid, false);
              if (roomIndex >= 0) {
                grid[dayIndex][periodIndex][roomIndex] = true;
                
                const entry: TimetableEntry = {
                  id: `entry-${Date.now()}-${Math.random()}`,
                  timeSlot: specialSlot.timeSlot,
                  subjectId: undefined,
                  facultyId: specialSlot.facultyRequired || undefined,
                  classroomId: this.classrooms[roomIndex].id,
                  classId: classId,
                  isSpecialSlot: true,
                  specialSlotId: specialSlot.id
                };
                
                entries.push(entry);
                console.log(`  - Placed for class ${classId} in ${this.classrooms[roomIndex].name}`);
              } else {
                console.warn(`  - Could not find available room for class ${classId}`);
              }
            });
          }
        } else {
          console.warn(`Could not find valid indices for special slot "${specialSlot.name}": dayIndex=${dayIndex}, periodIndex=${periodIndex}`);
        }
      }
    });
    
    console.log(`Special slots placement complete: ${entries.length} entries created`);
  }

  // Main subject placement algorithm using constraint satisfaction
  private placeSubjects(
    grid: boolean[][][], 
    entries: TimetableEntry[], 
    conflicts: TimetableConflict[]
  ): boolean {
    const subjectPlacements: Map<string, number> = new Map();
    const dailySubjectCount: Map<string, Map<number, number>> = new Map();
    
    // Initialize placement counters
    this.subjects.forEach(subject => {
      subjectPlacements.set(subject.id, 0);
      dailySubjectCount.set(subject.id, new Map());
    });
    
    // Sort subjects by priority (higher classes per week first, then by lab requirement)
    const sortedSubjects = [...this.subjects].sort((a, b) => {
      if (b.classesPerWeek !== a.classesPerWeek) {
        return b.classesPerWeek - a.classesPerWeek;
      }
      // Labs need priority for room allocation
      return (b.requiresLab ? 1 : 0) - (a.requiresLab ? 1 : 0);
    });
    
    console.log('Starting subject placement for', sortedSubjects.length, 'subjects');
    
    // Try to place each subject
    for (const subject of sortedSubjects) {
      const requiredPlacements = subject.classesPerWeek;
      let placedCount = 0;
      
      // Validate subject has necessary data
      if (!subject.classIds || subject.classIds.length === 0) {
        console.warn(`Subject ${subject.name} (${subject.code}) has no class IDs assigned - skipping`);
        conflicts.push({
          id: `conflict-${Date.now()}-${Math.random()}`,
          type: 'constraint_violation',
          description: `Subject ${subject.name} has no class assignments`,
          severity: 'critical' as any,
          affectedEntries: [],
          suggestedFix: 'Assign classes to this subject in Data Setup'
        });
        continue;
      }
      
      if (!subject.facultyId) {
        console.warn(`Subject ${subject.name} (${subject.code}) has no faculty assigned - skipping`);
        conflicts.push({
          id: `conflict-${Date.now()}-${Math.random()}`,
          type: 'constraint_violation',
          description: `Subject ${subject.name} has no faculty assigned`,
          severity: 'critical' as any,
          affectedEntries: [],
          suggestedFix: 'Assign faculty to this subject in Data Setup'
        });
        continue;
      }
      
      // Try to place required number of classes for this subject
      const maxAttempts = requiredPlacements * 20; // More attempts for better placement
      for (let attempt = 0; attempt < maxAttempts && placedCount < requiredPlacements; attempt++) {
        const placement = this.findBestPlacement(subject, grid, entries, dailySubjectCount);
        
        if (placement) {
          const { dayIndex, periodIndex, roomIndex } = placement;
          
          // Double-check daily limit
          const currentDailyCount = dailySubjectCount.get(subject.id)?.get(dayIndex) || 0;
          if (currentDailyCount >= subject.maxPerDay) {
            continue;
          }
          
          // Get the actual time slot
          const timeSlot = this.getTimeSlot(dayIndex, periodIndex);
          if (!timeSlot) {
            console.error(`Could not find time slot for day ${dayIndex}, period ${periodIndex}`);
            continue;
          }
          
          // Mark slot as occupied
          grid[dayIndex][periodIndex][roomIndex] = true;
          
          // Update daily count
          dailySubjectCount.get(subject.id)!.set(dayIndex, currentDailyCount + 1);
          
          // Create entry with the correct time slot
          const classId = subject.classIds[0]; // Use first class ID
          
          const entry: TimetableEntry = {
            id: `entry-${Date.now()}-${Math.random()}`,
            timeSlot: timeSlot,
            subjectId: subject.id,
            facultyId: subject.facultyId,
            classroomId: this.classrooms[roomIndex].id,
            classId: classId,
            isSpecialSlot: false
          };
          
          entries.push(entry);
          placedCount++;
          
          console.log(`Placed ${subject.name} on ${timeSlot.day} period ${timeSlot.period} in ${this.classrooms[roomIndex].name} (${placedCount}/${requiredPlacements})`);
        }
      }
      
      // Check if we placed enough classes
      if (placedCount < requiredPlacements) {
        const severity = placedCount === 0 ? 'critical' : 'warning';
        conflicts.push({
          id: `conflict-${Date.now()}-${Math.random()}`,
          type: 'constraint_violation',
          description: `Could not place all required classes for ${subject.name}. Required: ${requiredPlacements}, Placed: ${placedCount}`,
          severity: severity as any,
          affectedEntries: [],
          suggestedFix: 'Add more available time slots, reduce subject requirements, or add more classrooms'
        });
        console.warn(`Incomplete placement for ${subject.name}: ${placedCount}/${requiredPlacements}`);
      } else {
        console.log(`✓ Successfully placed all classes for ${subject.name}: ${placedCount}/${requiredPlacements}`);
      }
    }
    
    // Return true if we have at least some entries
    // Only fail if we have NO entries at all
    const hasEntries = entries.length > 0;
    const criticalConflicts = conflicts.filter(c => c.severity === 'critical').length;
    
    console.log(`Placement complete: ${entries.length} entries created, ${criticalConflicts} critical conflicts`);
    
    return hasEntries;
  }

  // Find best placement for a subject
  private findBestPlacement(
    subject: Subject, 
    grid: boolean[][][], 
    entries: TimetableEntry[],
    dailySubjectCount: Map<string, Map<number, number>>
  ): { dayIndex: number, periodIndex: number, roomIndex: number } | null {
    const days = this.config.workingDays.length;
    const periodsPerDay = Math.floor(this.timeSlots.length / days);
    
    // Try each time slot with smart ordering
    const dayOrder = this.getBalancedDayOrder(subject.id, dailySubjectCount);
    
    for (const dayIndex of dayOrder) {
      // Check if we've hit the daily limit for this subject on this day
      const currentDailyCount = dailySubjectCount.get(subject.id)?.get(dayIndex) || 0;
      if (currentDailyCount >= subject.maxPerDay) {
        continue;
      }
      
      for (let periodIndex = 0; periodIndex < periodsPerDay; periodIndex++) {
        // Verify the time slot exists
        const timeSlot = this.getTimeSlot(dayIndex, periodIndex);
        if (!timeSlot) {
          continue;
        }
        
        // Check faculty availability
        if (!this.isFacultyAvailable(subject.facultyId, dayIndex, periodIndex, entries)) {
          continue;
        }
        
        // Check class availability (no double-booking for class)
        if (subject.classIds && subject.classIds.length > 0) {
          const classId = subject.classIds[0];
          if (this.isClassBusy(classId, dayIndex, periodIndex, entries)) {
            continue;
          }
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
  
  // Get balanced day order to distribute classes evenly
  private getBalancedDayOrder(subjectId: string, dailySubjectCount: Map<string, Map<number, number>>): number[] {
    const days = this.config.workingDays.length;
    const counts = dailySubjectCount.get(subjectId) || new Map();
    
    // Create array of day indices
    const dayIndices = Array.from({ length: days }, (_, i) => i);
    
    // Sort by current count (ascending) to balance load
    dayIndices.sort((a, b) => {
      const countA = counts.get(a) || 0;
      const countB = counts.get(b) || 0;
      return countA - countB;
    });
    
    return dayIndices;
  }
  
  // Check if a class is busy at given time
  private isClassBusy(classId: string, dayIndex: number, periodIndex: number, entries: TimetableEntry[]): boolean {
    return entries.some(entry => {
      const entryDayIndex = this.getDayIndex(entry.timeSlot.day);
      const entryPeriodIndex = this.getPeriodIndex(entry.timeSlot);
      
      return entry.classId === classId && 
             entryDayIndex === dayIndex && 
             entryPeriodIndex === periodIndex;
    });
  }

  // Check if faculty is available at given time
  private isFacultyAvailable(
    facultyId: string, 
    dayIndex: number, 
    periodIndex: number, 
    entries: TimetableEntry[]
  ): boolean {
    const faculty = this.faculties.find(f => f.id === facultyId);
    if (!faculty) {
      console.warn(`Faculty ${facultyId} not found`);
      return false;
    }
    
    // Check if faculty has unavailable slots for this time
    const timeSlot = this.getTimeSlot(dayIndex, periodIndex);
    if (timeSlot && faculty.unavailableSlots && faculty.unavailableSlots.length > 0) {
      const isUnavailable = faculty.unavailableSlots.some(slot => 
        slot.day === timeSlot.day && 
        slot.startTime === timeSlot.startTime
      );
      if (isUnavailable) {
        return false;
      }
    }
    
    // Check daily limit
    const dailyClasses = entries.filter(entry => 
      entry.facultyId === facultyId && 
      this.getDayIndex(entry.timeSlot.day) === dayIndex
    ).length;
    
    if (dailyClasses >= faculty.maxClassesPerDay) {
      return false;
    }
    
    // Check for time conflicts (no double-booking)
    const hasConflict = entries.some(entry => {
      const entryDayIndex = this.getDayIndex(entry.timeSlot.day);
      const entryPeriodIndex = this.getPeriodIndex(entry.timeSlot);
      
      return entry.facultyId === facultyId &&
             entryDayIndex === dayIndex &&
             entryPeriodIndex === periodIndex;
    });
    
    return !hasConflict;
  }

  // Find available room
  private findAvailableRoom(
    dayIndex: number, 
    periodIndex: number, 
    grid: boolean[][][], 
    requiresLab: boolean = false
  ): number {
    // First try to find exact match
    for (let roomIndex = 0; roomIndex < this.classrooms.length; roomIndex++) {
      const room = this.classrooms[roomIndex];
      
      // Check room type requirement
      if (requiresLab && room.type !== 'lab') {
        continue;
      }
      
      // Check if room has unavailable slots for this time
      const timeSlot = this.getTimeSlot(dayIndex, periodIndex);
      if (timeSlot && room.unavailableSlots && room.unavailableSlots.length > 0) {
        const isUnavailable = room.unavailableSlots.some(slot => 
          slot.day === timeSlot.day && 
          slot.startTime === timeSlot.startTime
        );
        if (isUnavailable) {
          continue;
        }
      }
      
      // Check grid availability
      if (!grid[dayIndex][periodIndex][roomIndex]) {
        return roomIndex;
      }
    }
    
    // If lab is required but none available, return -1
    if (requiresLab) {
      return -1;
    }
    
    // For non-lab subjects, try any available room type
    for (let roomIndex = 0; roomIndex < this.classrooms.length; roomIndex++) {
      if (!grid[dayIndex][periodIndex][roomIndex]) {
        const room = this.classrooms[roomIndex];
        
        // Check unavailable slots again
        const timeSlot = this.getTimeSlot(dayIndex, periodIndex);
        if (timeSlot && room.unavailableSlots && room.unavailableSlots.length > 0) {
          const isUnavailable = room.unavailableSlots.some(slot => 
            slot.day === timeSlot.day && 
            slot.startTime === timeSlot.startTime
          );
          if (isUnavailable) {
            continue;
          }
        }
        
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
    // Get all slots for this day
    const slotsForDay = this.timeSlots.filter(slot => slot.day === timeSlot.day);
    
    // Find the period index within that day
    const periodIndex = slotsForDay.findIndex(slot => 
      slot.startTime === timeSlot.startTime && slot.endTime === timeSlot.endTime
    );
    
    return periodIndex;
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
    // Calculate gaps in faculty and class schedules
    let totalGaps = 0;
    let totalDays = 0;
    
    // Group entries by faculty and day
    const facultyDaySchedules = new Map<string, Map<number, number[]>>();
    
    entries.forEach(entry => {
      if (!entry.facultyId) return;
      
      const dayIndex = this.getDayIndex(entry.timeSlot.day);
      const periodIndex = this.getPeriodIndex(entry.timeSlot);
      
      if (!facultyDaySchedules.has(entry.facultyId)) {
        facultyDaySchedules.set(entry.facultyId, new Map());
      }
      
      const daySchedule = facultyDaySchedules.get(entry.facultyId)!;
      if (!daySchedule.has(dayIndex)) {
        daySchedule.set(dayIndex, []);
      }
      
      daySchedule.get(dayIndex)!.push(periodIndex);
    });
    
    // Calculate gaps for each faculty-day combination
    facultyDaySchedules.forEach(daySchedule => {
      daySchedule.forEach(periods => {
        if (periods.length > 1) {
          periods.sort((a, b) => a - b);
          const gaps = periods[periods.length - 1] - periods[0] - (periods.length - 1);
          totalGaps += gaps;
          totalDays++;
        }
      });
    });
    
    // Calculate score (fewer gaps = higher score)
    const avgGaps = totalDays > 0 ? totalGaps / totalDays : 0;
    const score = Math.max(0, 100 - (avgGaps * 20)); // Each gap reduces score by 20
    
    return score;
  }

  private calculateFacultyLoadScore(entries: TimetableEntry[]): number {
    // Implementation for faculty load balancing scoring
    const facultyLoads = new Map<string, number>();
    
    entries.forEach(entry => {
      if (entry.facultyId) {
        facultyLoads.set(entry.facultyId, (facultyLoads.get(entry.facultyId) || 0) + 1);
      }
    });
    
    if (facultyLoads.size === 0) return 100;
    
    const loads = Array.from(facultyLoads.values());
    const avgLoad = loads.reduce((sum, load) => sum + load, 0) / loads.length;
    
    // Calculate standard deviation
    const variance = loads.reduce((sum, load) => sum + Math.pow(load - avgLoad, 2), 0) / loads.length;
    const stdDev = Math.sqrt(variance);
    
    // Lower standard deviation = better balance = higher score
    const score = Math.max(0, 100 - (stdDev * 10));
    
    return score;
  }

  private calculateLabUtilizationScore(entries: TimetableEntry[]): number {
    // Implementation for lab utilization scoring
    const labRooms = this.classrooms.filter(room => room.type === 'lab');
    
    if (labRooms.length === 0) return 100; // No labs to utilize
    
    const labEntries = entries.filter(entry => {
      const room = this.classrooms.find(r => r.id === entry.classroomId);
      return room && room.type === 'lab';
    });
    
    // Count how many lab periods are filled
    const totalLabSlots = labRooms.length * this.timeSlots.length;
    const usedLabSlots = labEntries.length;
    
    // Calculate utilization percentage
    const utilizationPercent = totalLabSlots > 0 ? (usedLabSlots / totalLabSlots) * 100 : 0;
    
    // Optimal utilization is around 70-80% (not too full, not too empty)
    const optimalMin = 60;
    const optimalMax = 85;
    
    let score = 100;
    if (utilizationPercent < optimalMin) {
      score = (utilizationPercent / optimalMin) * 100;
    } else if (utilizationPercent > optimalMax) {
      score = Math.max(50, 100 - ((utilizationPercent - optimalMax) * 2));
    }
    
    return score;
  }

  private calculateConflictScore(entries: TimetableEntry[]): number {
    // Implementation for conflict minimization scoring
    let conflictCount = 0;
    
    // Check for faculty double-booking
    const facultySlots = new Map<string, Set<string>>();
    entries.forEach(entry => {
      if (!entry.facultyId) return;
      
      const slotKey = `${entry.timeSlot.day}-${entry.timeSlot.startTime}`;
      
      if (!facultySlots.has(entry.facultyId)) {
        facultySlots.set(entry.facultyId, new Set());
      }
      
      if (facultySlots.get(entry.facultyId)!.has(slotKey)) {
        conflictCount++;
      } else {
        facultySlots.get(entry.facultyId)!.add(slotKey);
      }
    });
    
    // Check for class double-booking
    const classSlots = new Map<string, Set<string>>();
    entries.forEach(entry => {
      if (!entry.classId) return;
      
      const slotKey = `${entry.timeSlot.day}-${entry.timeSlot.startTime}`;
      
      if (!classSlots.has(entry.classId)) {
        classSlots.set(entry.classId, new Set());
      }
      
      if (classSlots.get(entry.classId)!.has(slotKey)) {
        conflictCount++;
      } else {
        classSlots.get(entry.classId)!.add(slotKey);
      }
    });
    
    // Check for classroom double-booking
    const roomSlots = new Map<string, Set<string>>();
    entries.forEach(entry => {
      if (!entry.classroomId) return;
      
      const slotKey = `${entry.timeSlot.day}-${entry.timeSlot.startTime}`;
      
      if (!roomSlots.has(entry.classroomId)) {
        roomSlots.set(entry.classroomId, new Set());
      }
      
      if (roomSlots.get(entry.classroomId)!.has(slotKey)) {
        conflictCount++;
      } else {
        roomSlots.get(entry.classroomId)!.add(slotKey);
      }
    });
    
    // Calculate score (no conflicts = 100, each conflict reduces score)
    const score = Math.max(0, 100 - (conflictCount * 10));
    
    return score;
  }
}

// Export utility functions
export const createGenerationConfig = (
  departmentId: string,
  semester: string,
  academicYear: string
): GenerationConfig => {
  // Generate time slots for all working days
  const workingDays: ('monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday')[] = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'];
  const dailySlots = [
    { startTime: '08:00', endTime: '09:00', period: 1 },
    { startTime: '09:00', endTime: '10:00', period: 2 },
    { startTime: '10:00', endTime: '11:00', period: 3 },
    { startTime: '11:00', endTime: '12:00', period: 4 },
    { startTime: '13:00', endTime: '14:00', period: 5 },
    { startTime: '14:00', endTime: '15:00', period: 6 },
  ];
  
  const timeSlots: TimeSlot[] = [];
  let idCounter = 1;
  
  workingDays.forEach(day => {
    dailySlots.forEach(slot => {
      timeSlots.push({
        id: String(idCounter++),
        day: day,
        startTime: slot.startTime,
        endTime: slot.endTime,
        period: slot.period
      });
    });
  });
  
  return {
    departmentId,
    semester,
    academicYear,
    workingDays,
    timeSlots,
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