// Department Setup Form Component
import { useState, useEffect } from 'react';
import { PlusIcon } from '@heroicons/react/24/outline';
import { timetableService } from '@/lib/timetable-service';
import { Department } from '@/types/timetable';

export const DepartmentSetupForm = () => {
  const [formData, setFormData] = useState({
    departmentName: '',
    departmentCode: '',
    classes: [{ name: 'First Year', divisions: [{ name: 'A', batches: [{ name: 'Batch 1', students: 30 }] }] }]
  });
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);

  useEffect(() => {
    loadDepartments();
  }, []);

  const loadDepartments = async () => {
    const deps = await timetableService.getDepartments();
    setDepartments(deps);
  };

  const handleSave = async () => {
    setLoading(true);
    setMessage(null);
    
    try {
      if (!formData.departmentName || !formData.departmentCode) {
        setMessage({ type: 'error', text: 'Please fill in department name and code' });
        setLoading(false);
        return;
      }

      // Check for duplicate code
      const existingDept = departments.find(d => d.code.toLowerCase() === formData.departmentCode.toLowerCase());
      if (existingDept) {
        setMessage({ type: 'error', text: `Department with code "${formData.departmentCode}" already exists!` });
        setLoading(false);
        return;
      }

      const result = await timetableService.createDepartment({
        name: formData.departmentName,
        code: formData.departmentCode,
        classes: []
      });

      if (result.error) {
        setMessage({ type: 'error', text: result.error });
      } else if (result.data) {
        setMessage({ type: 'success', text: 'Department created successfully!' });
        loadDepartments();
        setFormData({
          departmentName: '',
          departmentCode: '',
          classes: [{ name: 'First Year', divisions: [{ name: 'A', batches: [{ name: 'Batch 1', students: 30 }] }] }]
        });
      }
    } catch (error) {
      console.error('Error saving department:', error);
      setMessage({ type: 'error', text: 'An error occurred while saving' });
    }
    
    setLoading(false);
  };

  return (
    <div className="space-y-6">
      <h3 className="text-2xl font-semibold text-white mb-4">Department & Class Structure</h3>
      
      {message && (
        <div className={`p-4 rounded-lg ${message.type === 'success' ? 'bg-green-500/20 text-green-200' : 'bg-red-500/20 text-red-200'}`}>
          {message.text}
        </div>
      )}

      {departments.length > 0 && (
        <div className="bg-white/5 rounded-lg p-4 border border-white/10">
          <h4 className="text-white font-medium mb-2">Existing Departments</h4>
          <div className="space-y-2">
            {departments.map(dept => (
              <div key={dept.id} className="flex items-center justify-between p-2 bg-white/5 rounded">
                <span className="text-white/80">{dept.name} ({dept.code})</span>
              </div>
            ))}
          </div>
        </div>
      )}
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label className="block text-white/80 font-medium mb-2">Department Name</label>
          <input
            type="text"
            value={formData.departmentName}
            onChange={(e) => setFormData({...formData, departmentName: e.target.value})}
            className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white placeholder-white/50 focus:outline-none focus:border-blue-400"
            placeholder="e.g., Computer Science & Engineering"
          />
        </div>
        
        <div>
          <label className="block text-white/80 font-medium mb-2">Department Code</label>
          <input
            type="text"
            value={formData.departmentCode}
            onChange={(e) => setFormData({...formData, departmentCode: e.target.value})}
            className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white placeholder-white/50 focus:outline-none focus:border-blue-400"
            placeholder="e.g., CSE"
          />
        </div>
      </div>

      <div className="space-y-4">
        <h4 className="text-lg font-medium text-white">Class Structure</h4>
        {formData.classes.map((classItem, classIndex) => (
          <div key={classIndex} className="bg-white/5 rounded-lg p-4 border border-white/10">
            <div className="flex items-center justify-between mb-4">
              <input
                type="text"
                value={classItem.name}
                onChange={(e) => {
                  const newClasses = [...formData.classes];
                  newClasses[classIndex].name = e.target.value;
                  setFormData({...formData, classes: newClasses});
                }}
                className="bg-white/10 border border-white/20 rounded px-3 py-2 text-white"
                placeholder="Class name"
              />
              <button className="text-red-400 hover:text-red-300">Remove</button>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {classItem.divisions.map((division, divIndex) => (
                <div key={divIndex} className="bg-white/5 rounded p-3">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-white/80">Division {division.name}</span>
                    <button className="text-blue-400 hover:text-blue-300 text-sm">Add Batch</button>
                  </div>
                  
                  {division.batches.map((batch, batchIndex) => (
                    <div key={batchIndex} className="flex items-center space-x-2 mb-1">
                      <input
                        type="text"
                        value={batch.name}
                        onChange={(e) => {
                          const newClasses = [...formData.classes];
                          newClasses[classIndex].divisions[divIndex].batches[batchIndex].name = e.target.value;
                          setFormData({...formData, classes: newClasses});
                        }}
                        className="bg-white/10 border border-white/20 rounded px-2 py-1 text-white text-sm flex-1"
                        placeholder="Batch name"
                      />
                      <input
                        type="number"
                        value={batch.students}
                        onChange={(e) => {
                          const newClasses = [...formData.classes];
                          newClasses[classIndex].divisions[divIndex].batches[batchIndex].students = parseInt(e.target.value) || 0;
                          setFormData({...formData, classes: newClasses});
                        }}
                        className="bg-white/10 border border-white/20 rounded px-2 py-1 text-white text-sm w-20"
                        placeholder="Students"
                      />
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        ))}
        
        <button className="flex items-center space-x-2 text-blue-400 hover:text-blue-300">
          <PlusIcon className="h-4 w-4" />
          <span>Add Class</span>
        </button>
      </div>

      <div className="flex justify-end space-x-4">
        <button 
          onClick={handleSave}
          disabled={loading}
          className="px-6 py-3 bg-blue-500 hover:bg-blue-600 disabled:bg-gray-500 rounded-lg text-white font-medium transition-colors"
        >
          {loading ? 'Saving...' : 'Save Department'}
        </button>
      </div>
    </div>
  );
};

// Faculty Setup Form Component
import { Faculty } from '@/types/timetable';

export const FacultySetupForm = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    department: '',
    maxClassesPerDay: 6,
    avgLeavesPerMonth: 2
  });
  const [faculties, setFaculties] = useState<Faculty[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);

  useEffect(() => {
    loadFaculties();
  }, []);

  const loadFaculties = async () => {
    const facs = await timetableService.getFaculties();
    setFaculties(facs);
  };

  const handleSave = async () => {
    setLoading(true);
    setMessage(null);
    
    try {
      if (!formData.name || !formData.email || !formData.department) {
        setMessage({ type: 'error', text: 'Please fill in all required fields' });
        setLoading(false);
        return;
      }

      const result = await timetableService.createFaculty({
        name: formData.name,
        email: formData.email,
        department: formData.department,
        maxClassesPerDay: formData.maxClassesPerDay,
        avgLeavesPerMonth: formData.avgLeavesPerMonth,
        subjects: [],
        unavailableSlots: []
      });

      if (result.error) {
        setMessage({ type: 'error', text: result.error });
      } else if (result.data) {
        setMessage({ type: 'success', text: 'Faculty added successfully!' });
        loadFaculties();
        setFormData({
          name: '',
          email: '',
          department: '',
          maxClassesPerDay: 6,
          avgLeavesPerMonth: 2
        });
      }
    } catch (error) {
      console.error('Error saving faculty:', error);
      setMessage({ type: 'error', text: 'An error occurred while saving' });
    }
    
    setLoading(false);
  };

  return (
    <div className="space-y-6">
      <h3 className="text-2xl font-semibold text-white mb-4">Faculty Management</h3>
      
      {message && (
        <div className={`p-4 rounded-lg ${message.type === 'success' ? 'bg-green-500/20 text-green-200' : 'bg-red-500/20 text-red-200'}`}>
          {message.text}
        </div>
      )}

      {faculties.length > 0 && (
        <div className="bg-white/5 rounded-lg p-4 border border-white/10">
          <h4 className="text-white font-medium mb-2">Existing Faculty</h4>
          <div className="space-y-2">
            {faculties.map(fac => (
              <div key={fac.id} className="flex items-center justify-between p-2 bg-white/5 rounded">
                <div>
                  <span className="text-white/80 font-medium">{fac.name}</span>
                  <span className="text-white/60 text-sm ml-2">({fac.department})</span>
                </div>
                <span className="text-white/60 text-sm">{fac.email}</span>
              </div>
            ))}
          </div>
        </div>
      )}
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <div>
          <label className="block text-white/80 font-medium mb-2">Faculty Name</label>
          <input
            type="text"
            value={formData.name}
            onChange={(e) => setFormData({...formData, name: e.target.value})}
            className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white placeholder-white/50 focus:outline-none focus:border-blue-400"
            placeholder="Full Name"
          />
        </div>
        
        <div>
          <label className="block text-white/80 font-medium mb-2">Email</label>
          <input
            type="email"
            value={formData.email}
            onChange={(e) => setFormData({...formData, email: e.target.value})}
            className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white placeholder-white/50 focus:outline-none focus:border-blue-400"
            placeholder="email@domain.com"
          />
        </div>
        
        <div>
          <label className="block text-white/80 font-medium mb-2">Department</label>
          <input
            type="text"
            value={formData.department}
            onChange={(e) => setFormData({...formData, department: e.target.value})}
            className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white placeholder-white/50 focus:outline-none focus:border-blue-400"
            placeholder="e.g., CSE, ECE, ME"
          />
        </div>
        
        <div>
          <label className="block text-white/80 font-medium mb-2">Max Classes/Day</label>
          <input
            type="number"
            min="1"
            max="8"
            value={formData.maxClassesPerDay}
            onChange={(e) => setFormData({...formData, maxClassesPerDay: parseInt(e.target.value) || 6})}
            className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white placeholder-white/50 focus:outline-none focus:border-blue-400"
          />
        </div>
        
        <div>
          <label className="block text-white/80 font-medium mb-2">Avg Leaves/Month</label>
          <input
            type="number"
            min="0"
            max="10"
            value={formData.avgLeavesPerMonth}
            onChange={(e) => setFormData({...formData, avgLeavesPerMonth: parseInt(e.target.value) || 2})}
            className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white placeholder-white/50 focus:outline-none focus:border-blue-400"
          />
        </div>
      </div>

      <div className="flex justify-end space-x-4">
        <button 
          onClick={handleSave}
          disabled={loading}
          className="px-6 py-3 bg-blue-500 hover:bg-blue-600 disabled:bg-gray-500 rounded-lg text-white font-medium transition-colors"
        >
          {loading ? 'Saving...' : 'Add Faculty'}
        </button>
      </div>
    </div>
  );
};

// Subject Setup Form Component
import { Subject } from '@/types/timetable';

export const SubjectSetupForm = () => {
  const [formData, setFormData] = useState({
    name: '',
    code: '',
    classesPerWeek: 4,
    maxPerDay: 2,
    duration: 60,
    requiresLab: false,
    facultyId: '',
    classIds: []
  });
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [faculties, setFaculties] = useState<Faculty[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);

  useEffect(() => {
    loadSubjects();
    loadFaculties();
  }, []);

  const loadSubjects = async () => {
    const subs = await timetableService.getSubjects();
    setSubjects(subs);
  };

  const loadFaculties = async () => {
    const facs = await timetableService.getFaculties();
    setFaculties(facs);
  };

  const handleSave = async () => {
    setLoading(true);
    setMessage(null);
    
    try {
      if (!formData.name || !formData.code || !formData.facultyId) {
        setMessage({ type: 'error', text: 'Please fill in all required fields' });
        setLoading(false);
        return;
      }

      const result = await timetableService.createSubject({
        name: formData.name,
        code: formData.code,
        classesPerWeek: formData.classesPerWeek,
        maxPerDay: formData.maxPerDay,
        duration: formData.duration,
        requiresLab: formData.requiresLab,
        facultyId: formData.facultyId,
        classIds: formData.classIds
      });

      if (result.error) {
        setMessage({ type: 'error', text: result.error });
      } else if (result.data) {
        setMessage({ type: 'success', text: 'Subject added successfully!' });
        loadSubjects();
        setFormData({
          name: '',
          code: '',
          classesPerWeek: 4,
          maxPerDay: 2,
          duration: 60,
          requiresLab: false,
          facultyId: '',
          classIds: []
        });
      }
    } catch (error) {
      console.error('Error saving subject:', error);
      setMessage({ type: 'error', text: 'An error occurred while saving' });
    }
    
    setLoading(false);
  };

  return (
    <div className="space-y-6">
      <h3 className="text-2xl font-semibold text-white mb-4">Subject Configuration</h3>
      
      {message && (
        <div className={`p-4 rounded-lg ${message.type === 'success' ? 'bg-green-500/20 text-green-200' : 'bg-red-500/20 text-red-200'}`}>
          {message.text}
        </div>
      )}

      {subjects.length > 0 && (
        <div className="bg-white/5 rounded-lg p-4 border border-white/10">
          <h4 className="text-white font-medium mb-2">Existing Subjects</h4>
          <div className="space-y-2">
            {subjects.map(sub => (
              <div key={sub.id} className="flex items-center justify-between p-2 bg-white/5 rounded">
                <div>
                  <span className="text-white/80 font-medium">{sub.name}</span>
                  <span className="text-white/60 text-sm ml-2">({sub.code})</span>
                </div>
                <span className="text-white/60 text-sm">{sub.classesPerWeek} classes/week</span>
              </div>
            ))}
          </div>
        </div>
      )}
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <div>
          <label className="block text-white/80 font-medium mb-2">Subject Name</label>
          <input
            type="text"
            value={formData.name}
            onChange={(e) => setFormData({...formData, name: e.target.value})}
            className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white placeholder-white/50 focus:outline-none focus:border-blue-400"
            placeholder="e.g., Data Structures"
          />
        </div>
        
        <div>
          <label className="block text-white/80 font-medium mb-2">Subject Code</label>
          <input
            type="text"
            value={formData.code}
            onChange={(e) => setFormData({...formData, code: e.target.value})}
            className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white placeholder-white/50 focus:outline-none focus:border-blue-400"
            placeholder="e.g., CS201"
          />
        </div>
        
        <div>
          <label className="block text-white/80 font-medium mb-2">Classes Per Week</label>
          <input
            type="number"
            min="1"
            max="10"
            value={formData.classesPerWeek}
            onChange={(e) => setFormData({...formData, classesPerWeek: parseInt(e.target.value) || 4})}
            className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white placeholder-white/50 focus:outline-none focus:border-blue-400"
          />
        </div>
        
        <div>
          <label className="block text-white/80 font-medium mb-2">Max Per Day</label>
          <input
            type="number"
            min="1"
            max="4"
            value={formData.maxPerDay}
            onChange={(e) => setFormData({...formData, maxPerDay: parseInt(e.target.value) || 2})}
            className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white placeholder-white/50 focus:outline-none focus:border-blue-400"
          />
        </div>
        
        <div>
          <label className="block text-white/80 font-medium mb-2">Duration (minutes)</label>
          <select 
            value={formData.duration}
            onChange={(e) => setFormData({...formData, duration: parseInt(e.target.value)})}
            className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white focus:outline-none focus:border-blue-400 [&>option]:bg-gray-800 [&>option]:text-white"
          >
            <option value="60" className="bg-gray-800 text-white">60 minutes</option>
            <option value="90" className="bg-gray-800 text-white">90 minutes</option>
            <option value="120" className="bg-gray-800 text-white">120 minutes</option>
          </select>
        </div>
        
        <div>
          <label className="block text-white/80 font-medium mb-2">Assigned Faculty</label>
          <select 
            value={formData.facultyId}
            onChange={(e) => setFormData({...formData, facultyId: e.target.value})}
            className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white focus:outline-none focus:border-blue-400 [&>option]:bg-gray-800 [&>option]:text-white"
          >
            <option value="" className="bg-gray-800 text-white">Select Faculty</option>
            {faculties.map(faculty => (
              <option key={faculty.id} value={faculty.id} className="bg-gray-800 text-white">{faculty.name}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex items-center space-x-4">
        <label className="flex items-center space-x-2">
          <input 
            type="checkbox" 
            checked={formData.requiresLab}
            onChange={(e) => setFormData({...formData, requiresLab: e.target.checked})}
            className="rounded" 
          />
          <span className="text-white/80">Requires Lab</span>
        </label>
      </div>

      <div className="flex justify-end space-x-4">
        <button 
          onClick={handleSave}
          disabled={loading}
          className="px-6 py-3 bg-blue-500 hover:bg-blue-600 disabled:bg-gray-500 rounded-lg text-white font-medium transition-colors"
        >
          {loading ? 'Saving...' : 'Add Subject'}
        </button>
      </div>
    </div>
  );
};

// Classroom Setup Form Component
import { Classroom } from '@/types/timetable';

export const ClassroomSetupForm = () => {
  const [formData, setFormData] = useState({
    name: '',
    capacity: 60,
    type: 'regular' as 'regular' | 'lab' | 'auditorium' | 'seminar',
    equipment: [] as string[]
  });
  const [classrooms, setClassrooms] = useState<Classroom[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);

  useEffect(() => {
    loadClassrooms();
  }, []);

  const loadClassrooms = async () => {
    const rooms = await timetableService.getClassrooms();
    setClassrooms(rooms);
  };

  const handleSave = async () => {
    setLoading(true);
    setMessage(null);
    
    try {
      if (!formData.name) {
        setMessage({ type: 'error', text: 'Please enter a classroom name' });
        setLoading(false);
        return;
      }

      const result = await timetableService.createClassroom({
        name: formData.name,
        capacity: formData.capacity,
        type: formData.type,
        equipment: formData.equipment,
        unavailableSlots: []
      });

      if (result.error) {
        setMessage({ type: 'error', text: result.error });
      } else if (result.data) {
        setMessage({ type: 'success', text: 'Classroom added successfully!' });
        loadClassrooms();
        setFormData({
          name: '',
          capacity: 60,
          type: 'regular',
          equipment: []
        });
      }
    } catch (error) {
      console.error('Error saving classroom:', error);
      setMessage({ type: 'error', text: 'An error occurred while saving' });
    }
    
    setLoading(false);
  };

  const toggleEquipment = (equipment: string) => {
    if (formData.equipment.includes(equipment)) {
      setFormData({...formData, equipment: formData.equipment.filter(e => e !== equipment)});
    } else {
      setFormData({...formData, equipment: [...formData.equipment, equipment]});
    }
  };

  return (
    <div className="space-y-6">
      <h3 className="text-2xl font-semibold text-white mb-4">Classrooms & Labs</h3>
      
      {message && (
        <div className={`p-4 rounded-lg ${message.type === 'success' ? 'bg-green-500/20 text-green-200' : 'bg-red-500/20 text-red-200'}`}>
          {message.text}
        </div>
      )}

      {classrooms.length > 0 && (
        <div className="bg-white/5 rounded-lg p-4 border border-white/10">
          <h4 className="text-white font-medium mb-2">Existing Classrooms</h4>
          <div className="space-y-2">
            {classrooms.map(room => (
              <div key={room.id} className="flex items-center justify-between p-2 bg-white/5 rounded">
                <div>
                  <span className="text-white/80 font-medium">{room.name}</span>
                  <span className="text-white/60 text-sm ml-2">({room.type})</span>
                </div>
                <span className="text-white/60 text-sm">Capacity: {room.capacity}</span>
              </div>
            ))}
          </div>
        </div>
      )}
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div>
          <label className="block text-white/80 font-medium mb-2">Room Name</label>
          <input
            type="text"
            value={formData.name}
            onChange={(e) => setFormData({...formData, name: e.target.value})}
            className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white placeholder-white/50 focus:outline-none focus:border-blue-400"
            placeholder="e.g., Room 101"
          />
        </div>
        
        <div>
          <label className="block text-white/80 font-medium mb-2">Capacity</label>
          <input
            type="number"
            min="10"
            max="200"
            value={formData.capacity}
            onChange={(e) => setFormData({...formData, capacity: parseInt(e.target.value) || 60})}
            className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white placeholder-white/50 focus:outline-none focus:border-blue-400"
            placeholder="60"
          />
        </div>
        
        <div>
          <label className="block text-white/80 font-medium mb-2">Room Type</label>
          <select 
            value={formData.type}
            onChange={(e) => setFormData({...formData, type: e.target.value as any})}
            className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white focus:outline-none focus:border-blue-400 [&>option]:bg-gray-800 [&>option]:text-white"
          >
            <option value="regular" className="bg-gray-800 text-white">Regular Classroom</option>
            <option value="lab" className="bg-gray-800 text-white">Laboratory</option>
            <option value="auditorium" className="bg-gray-800 text-white">Auditorium</option>
            <option value="seminar" className="bg-gray-800 text-white">Seminar Hall</option>
          </select>
        </div>
      </div>

      <div>
        <label className="block text-white/80 font-medium mb-2">Available Equipment</label>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {['Projector', 'Smart Board', 'Audio System', 'Air Conditioning', 'Computers', 'Laboratory Equipment', 'Whiteboard', 'WiFi'].map(equipment => (
            <label key={equipment} className="flex items-center space-x-2">
              <input 
                type="checkbox" 
                checked={formData.equipment.includes(equipment)}
                onChange={() => toggleEquipment(equipment)}
                className="rounded" 
              />
              <span className="text-white/70">{equipment}</span>
            </label>
          ))}
        </div>
      </div>

      <div className="flex justify-end space-x-4">
        <button 
          onClick={handleSave}
          disabled={loading}
          className="px-6 py-3 bg-blue-500 hover:bg-blue-600 disabled:bg-gray-500 rounded-lg text-white font-medium transition-colors"
        >
          {loading ? 'Saving...' : 'Add Classroom'}
        </button>
      </div>
    </div>
  );
};