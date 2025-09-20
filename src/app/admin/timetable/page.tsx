'use client';

import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { User } from '@supabase/supabase-js';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { 
  ClockIcon,
  CalendarDaysIcon,
  AcademicCapIcon,
  BuildingOfficeIcon,
  UserGroupIcon,
  CogIcon,
  ChartBarIcon,
  DocumentTextIcon,
  ArrowLeftIcon,
  SparklesIcon,
  PlusIcon,
  PlayIcon,
  EyeIcon,
  Cog6ToothIcon,
  CheckCircleIcon,
  ExclamationTriangleIcon
} from '@heroicons/react/24/outline';

// Import types
import { 
  Department, 
  Faculty, 
  Subject, 
  Classroom, 
  Timetable, 
  TimetableGeneration 
} from '@/types/timetable';

// Import components
import { 
  DepartmentSetupForm, 
  FacultySetupForm, 
  SubjectSetupForm, 
  ClassroomSetupForm 
} from '@/components/timetable/SetupForms';
import { 
  ConfigureConstraintsTab, 
  GenerateTimetableTab, 
  ViewManageTab 
} from '@/components/timetable/TabComponents';

export default function TimetablePage() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'setup' | 'generate' | 'view' | 'configure'>('setup');
  const [departments, setDepartments] = useState<Department[]>([]);
  const [faculties, setFaculties] = useState<Faculty[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [classrooms, setClassrooms] = useState<Classroom[]>([]);
  const [timetables, setTimetables] = useState<Timetable[]>([]);
  const [generations, setGenerations] = useState<TimetableGeneration[]>([]);
  
  const router = useRouter();

  useEffect(() => {
    const getUser = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        router.push('/admin/login');
        return;
      }
      setUser(user);
      setLoading(false);
    };

    getUser();
  }, [router]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-900 via-purple-900 to-pink-900 flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-white"></div>
      </div>
    );
  }

  const TabButton = ({ id, label, icon: Icon, isActive }: { 
    id: string, 
    label: string, 
    icon: any, 
    isActive: boolean 
  }) => (
    <button
      onClick={() => setActiveTab(id as any)}
      className={`flex items-center space-x-2 px-6 py-3 rounded-lg font-medium transition-all duration-300 ${
        isActive 
          ? 'bg-white/20 text-white border border-white/30' 
          : 'text-white/70 hover:text-white hover:bg-white/10'
      }`}
    >
      <Icon className="h-5 w-5" />
      <span>{label}</span>
    </button>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-900 via-purple-900 to-pink-900">
      {/* Header */}
      <div className="bg-black/20 backdrop-blur-md border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-4">
              <Link
                href="/admin/dashboard"
                className="flex items-center space-x-2 text-white/80 hover:text-white transition-colors"
              >
                <ArrowLeftIcon className="h-5 w-5" />
                <span>Back to Dashboard</span>
              </Link>
            </div>
            <div className="flex items-center space-x-4">
              <CalendarDaysIcon className="h-8 w-8 text-white" />
              <h1 className="text-2xl font-bold text-white">Timetable Optimization</h1>
            </div>
            <div className="text-sm text-white/60">
              Welcome, {user?.email}
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-4 mb-8">
          <TabButton id="setup" label="Data Setup" icon={BuildingOfficeIcon} isActive={activeTab === 'setup'} />
          <TabButton id="configure" label="Configure Constraints" icon={Cog6ToothIcon} isActive={activeTab === 'configure'} />
          <TabButton id="generate" label="Generate Timetables" icon={SparklesIcon} isActive={activeTab === 'generate'} />
          <TabButton id="view" label="View & Manage" icon={EyeIcon} isActive={activeTab === 'view'} />
        </div>

        {/* Tab Content */}
        {activeTab === 'setup' && <DataSetupTab />}
        {activeTab === 'configure' && <ConfigureConstraintsTab />}
        {activeTab === 'generate' && <GenerateTimetableTab />}
        {activeTab === 'view' && <ViewManageTab />}
      </div>
    </div>
  );
}

// Data Setup Tab Component
const DataSetupTab = () => {
  const [setupStep, setSetupStep] = useState<'departments' | 'faculties' | 'subjects' | 'classrooms'>('departments');
  
  const steps = [
    { id: 'departments', label: 'Departments & Classes', icon: AcademicCapIcon, completed: false },
    { id: 'faculties', label: 'Faculties', icon: UserGroupIcon, completed: false },
    { id: 'subjects', label: 'Subjects', icon: DocumentTextIcon, completed: false },
    { id: 'classrooms', label: 'Classrooms & Labs', icon: BuildingOfficeIcon, completed: false },
  ];

  return (
    <div className="space-y-8">
      {/* Progress Steps */}
      <div className="bg-white/10 backdrop-blur-md rounded-xl p-6 border border-white/20">
        <h3 className="text-xl font-semibold text-white mb-6">Setup Progress</h3>
        <div className="flex flex-wrap gap-4">
          {steps.map((step, index) => (
            <button
              key={step.id}
              onClick={() => setSetupStep(step.id as any)}
              className={`flex items-center space-x-3 px-4 py-3 rounded-lg border transition-all duration-300 ${
                setupStep === step.id
                  ? 'bg-blue-500/20 border-blue-400 text-white'
                  : step.completed
                  ? 'bg-green-500/20 border-green-400 text-green-200'
                  : 'bg-white/5 border-white/20 text-white/70 hover:bg-white/10'
              }`}
            >
              <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                step.completed ? 'bg-green-500' : setupStep === step.id ? 'bg-blue-500' : 'bg-white/20'
              }`}>
                {step.completed ? (
                  <CheckCircleIcon className="h-5 w-5 text-white" />
                ) : (
                  <step.icon className="h-4 w-4 text-white" />
                )}
              </div>
              <span className="font-medium">{step.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Setup Forms */}
      <div className="bg-white/10 backdrop-blur-md rounded-xl p-8 border border-white/20">
        {setupStep === 'departments' && <DepartmentSetupForm />}
        {setupStep === 'faculties' && <FacultySetupForm />}
        {setupStep === 'subjects' && <SubjectSetupForm />}
        {setupStep === 'classrooms' && <ClassroomSetupForm />}
      </div>
    </div>
  );
};