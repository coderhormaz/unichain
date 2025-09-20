// Supabase integration for timetable system

import { supabase } from '@/lib/supabase';
import { 
  Department, 
  Faculty, 
  Subject, 
  Classroom, 
  Timetable, 
  TimetableGeneration,
  Constraint,
  SpecialSlot 
} from '@/types/timetable';

export class TimetableService {
  private supabase;

  constructor() {
    this.supabase = supabase;
  }

  // Department operations
  async createDepartment(department: Omit<Department, 'id' | 'createdAt' | 'updatedAt'>): Promise<Department | null> {
    const { data, error } = await this.supabase
      .from('departments')
      .insert([{
        name: department.name,
        code: department.code
      }])
      .select()
      .single();

    if (error) {
      console.error('Error creating department:', error);
      return null;
    }

    return this.mapDepartment(data);
  }

  async getDepartments(): Promise<Department[]> {
    const { data, error } = await this.supabase
      .from('departments')
      .select(`
        *,
        classes (
          *,
          divisions (
            *,
            batches (*)
          )
        )
      `);

    if (error) {
      console.error('Error fetching departments:', error);
      return [];
    }

    return data.map(this.mapDepartment);
  }

  // Faculty operations
  async createFaculty(faculty: Omit<Faculty, 'id' | 'createdAt' | 'updatedAt'>): Promise<Faculty | null> {
    const { data, error } = await this.supabase
      .from('faculties')
      .insert([{
        name: faculty.name,
        email: faculty.email,
        department: faculty.department,
        max_classes_per_day: faculty.maxClassesPerDay,
        avg_leaves_per_month: faculty.avgLeavesPerMonth,
        unavailable_slots: faculty.unavailableSlots
      }])
      .select()
      .single();

    if (error) {
      console.error('Error creating faculty:', error);
      return null;
    }

    return this.mapFaculty(data);
  }

  async getFaculties(): Promise<Faculty[]> {
    const { data, error } = await this.supabase
      .from('faculties')
      .select('*');

    if (error) {
      console.error('Error fetching faculties:', error);
      return [];
    }

    return data.map(this.mapFaculty);
  }

  // Subject operations
  async createSubject(subject: Omit<Subject, 'id' | 'createdAt' | 'updatedAt'>): Promise<Subject | null> {
    const { data, error } = await this.supabase
      .from('subjects')
      .insert([{
        name: subject.name,
        code: subject.code,
        classes_per_week: subject.classesPerWeek,
        max_per_day: subject.maxPerDay,
        duration: subject.duration,
        requires_lab: subject.requiresLab,
        faculty_id: subject.facultyId,
        class_ids: subject.classIds
      }])
      .select()
      .single();

    if (error) {
      console.error('Error creating subject:', error);
      return null;
    }

    return this.mapSubject(data);
  }

  async getSubjects(): Promise<Subject[]> {
    const { data, error } = await this.supabase
      .from('subjects')
      .select('*');

    if (error) {
      console.error('Error fetching subjects:', error);
      return [];
    }

    return data.map(this.mapSubject);
  }

  // Classroom operations
  async createClassroom(classroom: Omit<Classroom, 'id' | 'createdAt' | 'updatedAt'>): Promise<Classroom | null> {
    const { data, error } = await this.supabase
      .from('classrooms')
      .insert([{
        name: classroom.name,
        capacity: classroom.capacity,
        type: classroom.type,
        equipment: classroom.equipment,
        unavailable_slots: classroom.unavailableSlots
      }])
      .select()
      .single();

    if (error) {
      console.error('Error creating classroom:', error);
      return null;
    }

    return this.mapClassroom(data);
  }

  async getClassrooms(): Promise<Classroom[]> {
    const { data, error } = await this.supabase
      .from('classrooms')
      .select('*');

    if (error) {
      console.error('Error fetching classrooms:', error);
      return [];
    }

    return data.map(this.mapClassroom);
  }

  // Timetable operations
  async createTimetable(timetable: Omit<Timetable, 'id' | 'createdAt' | 'updatedAt'>): Promise<Timetable | null> {
    const { data, error } = await this.supabase
      .from('timetables')
      .insert([{
        name: timetable.name,
        department_id: timetable.departmentId,
        semester: timetable.semester,
        academic_year: timetable.academicYear,
        is_approved: timetable.isApproved,
        is_locked: timetable.isLocked,
        optimization_score: timetable.optimizationScore,
        conflicts: timetable.conflicts
      }])
      .select()
      .single();

    if (error) {
      console.error('Error creating timetable:', error);
      return null;
    }

    // Create timetable entries
    if (timetable.entries.length > 0) {
      const entriesData = timetable.entries.map(entry => ({
        timetable_id: data.id,
        time_slot: entry.timeSlot,
        subject_id: entry.subjectId,
        faculty_id: entry.facultyId,
        classroom_id: entry.classroomId,
        class_id: entry.classId,
        division_id: entry.divisionId,
        batch_id: entry.batchId,
        is_special_slot: entry.isSpecialSlot,
        special_slot_id: entry.specialSlotId
      }));

      const { error: entriesError } = await this.supabase
        .from('timetable_entries')
        .insert(entriesData);

      if (entriesError) {
        console.error('Error creating timetable entries:', entriesError);
      }
    }

    return this.mapTimetable(data);
  }

  async getTimetables(departmentId?: string): Promise<Timetable[]> {
    let query = this.supabase
      .from('timetables')
      .select(`
        *,
        timetable_entries (*)
      `);

    if (departmentId) {
      query = query.eq('department_id', departmentId);
    }

    const { data, error } = await query;

    if (error) {
      console.error('Error fetching timetables:', error);
      return [];
    }

    return data.map(this.mapTimetable);
  }

  async approveTimetable(timetableId: string, approvedBy: string): Promise<boolean> {
    const { error } = await this.supabase
      .from('timetables')
      .update({
        is_approved: true,
        approved_at: new Date().toISOString(),
        approved_by: approvedBy
      })
      .eq('id', timetableId);

    if (error) {
      console.error('Error approving timetable:', error);
      return false;
    }

    return true;
  }

  async lockTimetable(timetableId: string): Promise<boolean> {
    const { error } = await this.supabase
      .from('timetables')
      .update({ is_locked: true })
      .eq('id', timetableId);

    if (error) {
      console.error('Error locking timetable:', error);
      return false;
    }

    return true;
  }

  // Timetable generation tracking
  async createTimetableGeneration(generation: Omit<TimetableGeneration, 'id' | 'createdAt'>): Promise<TimetableGeneration | null> {
    const { data, error } = await this.supabase
      .from('timetable_generations')
      .insert([{
        department_id: generation.departmentId,
        semester: generation.semester,
        academic_year: generation.academicYear,
        status: generation.status,
        progress: generation.progress,
        constraints: generation.constraints
      }])
      .select()
      .single();

    if (error) {
      console.error('Error creating timetable generation:', error);
      return null;
    }

    return this.mapTimetableGeneration(data);
  }

  async updateTimetableGenerationProgress(generationId: string, progress: number, status?: string): Promise<boolean> {
    const updates: any = { progress };
    if (status) updates.status = status;
    if (progress === 100) updates.completed_at = new Date().toISOString();

    const { error } = await this.supabase
      .from('timetable_generations')
      .update(updates)
      .eq('id', generationId);

    if (error) {
      console.error('Error updating generation progress:', error);
      return false;
    }

    return true;
  }

  // Constraints operations
  async getConstraints(): Promise<Constraint[]> {
    const { data, error } = await this.supabase
      .from('constraints')
      .select('*')
      .eq('is_active', true);

    if (error) {
      console.error('Error fetching constraints:', error);
      return [];
    }

    return data.map(this.mapConstraint);
  }

  async updateConstraint(constraintId: string, updates: Partial<Constraint>): Promise<boolean> {
    const { error } = await this.supabase
      .from('constraints')
      .update({
        description: updates.description,
        parameters: updates.parameters,
        priority: updates.priority,
        is_active: updates.isActive
      })
      .eq('id', constraintId);

    if (error) {
      console.error('Error updating constraint:', error);
      return false;
    }

    return true;
  }

  // Special slots operations
  async createSpecialSlot(specialSlot: Omit<SpecialSlot, 'id' | 'createdAt' | 'updatedAt'>): Promise<SpecialSlot | null> {
    const { data, error } = await this.supabase
      .from('special_slots')
      .insert([{
        name: specialSlot.name,
        type: specialSlot.type,
        time_slot: specialSlot.timeSlot,
        affected_classes: specialSlot.affectedClasses,
        is_fixed: specialSlot.isFixed,
        faculty_required: specialSlot.facultyRequired,
        classroom_required: specialSlot.classroomRequired
      }])
      .select()
      .single();

    if (error) {
      console.error('Error creating special slot:', error);
      return null;
    }

    return this.mapSpecialSlot(data);
  }

  async getSpecialSlots(): Promise<SpecialSlot[]> {
    const { data, error } = await this.supabase
      .from('special_slots')
      .select('*');

    if (error) {
      console.error('Error fetching special slots:', error);
      return [];
    }

    return data.map(this.mapSpecialSlot);
  }

  // Mapping functions to convert database records to TypeScript interfaces
  private mapDepartment(data: any): Department {
    return {
      id: data.id,
      name: data.name,
      code: data.code,
      classes: data.classes || [],
      createdAt: new Date(data.created_at),
      updatedAt: new Date(data.updated_at)
    };
  }

  private mapFaculty(data: any): Faculty {
    return {
      id: data.id,
      name: data.name,
      email: data.email,
      department: data.department,
      maxClassesPerDay: data.max_classes_per_day,
      avgLeavesPerMonth: data.avg_leaves_per_month,
      subjects: [],
      unavailableSlots: data.unavailable_slots || [],
      createdAt: new Date(data.created_at),
      updatedAt: new Date(data.updated_at)
    };
  }

  private mapSubject(data: any): Subject {
    return {
      id: data.id,
      name: data.name,
      code: data.code,
      classesPerWeek: data.classes_per_week,
      maxPerDay: data.max_per_day,
      duration: data.duration,
      requiresLab: data.requires_lab,
      facultyId: data.faculty_id,
      classIds: data.class_ids || [],
      createdAt: new Date(data.created_at),
      updatedAt: new Date(data.updated_at)
    };
  }

  private mapClassroom(data: any): Classroom {
    return {
      id: data.id,
      name: data.name,
      capacity: data.capacity,
      type: data.type,
      equipment: data.equipment || [],
      unavailableSlots: data.unavailable_slots || [],
      createdAt: new Date(data.created_at),
      updatedAt: new Date(data.updated_at)
    };
  }

  private mapTimetable(data: any): Timetable {
    return {
      id: data.id,
      name: data.name,
      departmentId: data.department_id,
      semester: data.semester,
      academicYear: data.academic_year,
      entries: data.timetable_entries || [],
      isApproved: data.is_approved,
      isLocked: data.is_locked,
      optimizationScore: data.optimization_score,
      conflicts: data.conflicts || [],
      createdAt: new Date(data.created_at),
      updatedAt: new Date(data.updated_at),
      approvedAt: data.approved_at ? new Date(data.approved_at) : undefined,
      approvedBy: data.approved_by
    };
  }

  private mapTimetableGeneration(data: any): TimetableGeneration {
    return {
      id: data.id,
      departmentId: data.department_id,
      semester: data.semester,
      academicYear: data.academic_year,
      status: data.status,
      progress: data.progress,
      generatedOptions: [],
      selectedOptionId: data.selected_option_id,
      constraints: data.constraints || [],
      createdAt: new Date(data.created_at),
      completedAt: data.completed_at ? new Date(data.completed_at) : undefined,
      errorMessage: data.error_message
    };
  }

  private mapConstraint(data: any): Constraint {
    return {
      id: data.id,
      type: data.type,
      description: data.description,
      parameters: data.parameters || {},
      priority: data.priority,
      isActive: data.is_active
    };
  }

  private mapSpecialSlot(data: any): SpecialSlot {
    return {
      id: data.id,
      name: data.name,
      type: data.type,
      timeSlot: data.time_slot,
      affectedClasses: data.affected_classes || [],
      isFixed: data.is_fixed,
      facultyRequired: data.faculty_required,
      classroomRequired: data.classroom_required
    };
  }
}

export const timetableService = new TimetableService();