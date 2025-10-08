// Core Timetable System Types

export interface Department {
  id: string;
  name: string;
  code: string;
  classes: Class[];
  createdAt: Date;
  updatedAt: Date;
}

export interface Class {
  id: string;
  name: string;
  departmentId: string;
  divisions: Division[];
  createdAt: Date;
  updatedAt: Date;
}

export interface Division {
  id: string;
  name: string;
  classId: string;
  batches: Batch[];
  createdAt: Date;
  updatedAt: Date;
}

export interface Batch {
  id: string;
  name: string;
  divisionId: string;
  studentCount: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface Faculty {
  id: string;
  name: string;
  email: string;
  department: string;
  maxClassesPerDay: number;
  avgLeavesPerMonth: number;
  subjects: string[]; // subject IDs
  unavailableSlots: TimeSlot[];
  createdAt: Date;
  updatedAt: Date;
}

export interface Subject {
  id: string;
  name: string;
  code: string;
  classesPerWeek: number;
  maxPerDay: number;
  duration: number; // in minutes
  requiresLab: boolean;
  facultyId: string;
  classIds: string[];
  createdAt: Date;
  updatedAt: Date;
}

export interface Classroom {
  id: string;
  name: string;
  capacity: number;
  type: 'regular' | 'lab' | 'auditorium' | 'seminar';
  equipment: string[];
  unavailableSlots: TimeSlot[];
  createdAt: Date;
  updatedAt: Date;
}

export interface TimeSlot {
  id: string;
  day: 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday';
  startTime: string; // HH:mm format
  endTime: string; // HH:mm format
  period: number;
}

export interface Constraint {
  id: string;
  type: 'fixed_slot' | 'no_faculty_double_booking' | 'no_classroom_overlap' | 'max_classes_per_day' | 'special_slot';
  description: string;
  parameters: Record<string, any>;
  priority: 'high' | 'medium' | 'low';
  isActive: boolean;
}

export interface SpecialSlot {
  id: string;
  name: string;
  type: 'guest_lecture' | 'ncc' | 'sports' | 'assembly' | 'break' | 'lunch';
  timeSlot: TimeSlot;
  affectedClasses: string[];
  isFixed: boolean;
  facultyRequired?: string;
  classroomRequired?: string;
}

export interface TimetableEntry {
  id: string;
  timeSlot: TimeSlot;
  subjectId?: string;
  facultyId?: string;
  classroomId?: string;
  classId?: string;
  divisionId?: string;
  batchId?: string;
  isSpecialSlot: boolean;
  specialSlotId?: string;
}

export interface Timetable {
  id: string;
  name: string;
  departmentId: string;
  semester: string;
  academicYear: string;
  entries: TimetableEntry[];
  isApproved: boolean;
  isLocked: boolean;
  optimizationScore: number;
  conflicts: TimetableConflict[];
  createdAt: Date;
  updatedAt: Date;
  approvedAt?: Date;
  approvedBy?: string;
}

export interface TimetableConflict {
  id: string;
  type: 'faculty_double_booking' | 'classroom_overlap' | 'student_overlap' | 'constraint_violation';
  description: string;
  severity: 'critical' | 'warning' | 'info';
  affectedEntries: string[];
  suggestedFix?: string;
}

export interface TimetableGeneration {
  id: string;
  departmentId: string;
  semester: string;
  academicYear: string;
  status: 'pending' | 'generating' | 'completed' | 'failed';
  progress: number;
  generatedOptions: Timetable[];
  selectedOptionId?: string;
  constraints: Constraint[];
  createdAt: Date;
  completedAt?: Date;
  errorMessage?: string;
}

// Generation Engine Types
export interface GenerationConfig {
  departmentId: string;
  semester: string;
  academicYear: string;
  workingDays: string[];
  timeSlots: TimeSlot[];
  constraints: Constraint[];
  specialSlots: SpecialSlot[];
  maxIterations: number;
  optimizationTargets: OptimizationTarget[];
}

export interface OptimizationTarget {
  type: 'minimize_gaps' | 'balance_faculty_load' | 'maximize_lab_utilization' | 'minimize_conflicts';
  weight: number;
  priority: number;
}

// View and Display Types
export interface TimetableView {
  departmentId: string;
  classId?: string;
  facultyId?: string;
  classroomId?: string;
  viewType: 'department' | 'class' | 'faculty' | 'classroom';
}

export interface WeeklyGrid {
  days: string[];
  timeSlots: TimeSlot[];
  entries: TimetableEntry[][];
}

// API Response Types
export interface TimetableGenerationResponse {
  success: boolean;
  message: string;
  generationId: string;
  estimatedTime: number;
}

export interface TimetableListResponse {
  timetables: Timetable[];
  total: number;
  page: number;
  limit: number;
}

// Form Input Types
export interface DepartmentFormData {
  name: string;
  code: string;
}

export interface ClassFormData {
  name: string;
  departmentId: string;
}

export interface FacultyFormData {
  name: string;
  email: string;
  department: string;
  maxClassesPerDay: number;
  avgLeavesPerMonth: number;
}

export interface SubjectFormData {
  name: string;
  code: string;
  classesPerWeek: number;
  maxPerDay: number;
  duration: number;
  requiresLab: boolean;
  facultyId: string;
  classIds: string[];
}

export interface ClassroomFormData {
  name: string;
  capacity: number;
  type: 'regular' | 'lab' | 'auditorium' | 'seminar';
  equipment: string[];
}

export interface ConstraintFormData {
  type: string;
  description: string;
  parameters: Record<string, any>;
  priority: 'high' | 'medium' | 'low';
}