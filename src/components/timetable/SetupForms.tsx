// Department Setup Form Component
import { useState } from 'react';
import { PlusIcon } from '@heroicons/react/24/outline';

export const DepartmentSetupForm = () => {
  const [formData, setFormData] = useState({
    departmentName: '',
    departmentCode: '',
    classes: [{ name: 'First Year', divisions: [{ name: 'A', batches: [{ name: 'Batch 1', students: 30 }] }] }]
  });

  return (
    <div className="space-y-6">
      <h3 className="text-2xl font-semibold text-white mb-4">Department & Class Structure</h3>
      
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
        <button className="px-6 py-3 bg-white/10 border border-white/20 rounded-lg text-white hover:bg-white/20 transition-colors">
          Save Draft
        </button>
        <button className="px-6 py-3 bg-blue-500 hover:bg-blue-600 rounded-lg text-white font-medium transition-colors">
          Save & Continue
        </button>
      </div>
    </div>
  );
};

// Faculty Setup Form Component
export const FacultySetupForm = () => {
  return (
    <div className="space-y-6">
      <h3 className="text-2xl font-semibold text-white mb-4">Faculty Management</h3>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <div>
          <label className="block text-white/80 font-medium mb-2">Faculty Name</label>
          <input
            type="text"
            className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white placeholder-white/50 focus:outline-none focus:border-blue-400"
            placeholder="Full Name"
          />
        </div>
        
        <div>
          <label className="block text-white/80 font-medium mb-2">Email</label>
          <input
            type="email"
            className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white placeholder-white/50 focus:outline-none focus:border-blue-400"
            placeholder="email@domain.com"
          />
        </div>
        
        <div>
          <label className="block text-white/80 font-medium mb-2">Department</label>
          <select className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white focus:outline-none focus:border-blue-400">
            <option value="">Select Department</option>
            <option value="cse">Computer Science</option>
            <option value="ece">Electronics</option>
            <option value="me">Mechanical</option>
          </select>
        </div>
        
        <div>
          <label className="block text-white/80 font-medium mb-2">Max Classes/Day</label>
          <input
            type="number"
            min="1"
            max="8"
            defaultValue="6"
            className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white placeholder-white/50 focus:outline-none focus:border-blue-400"
          />
        </div>
        
        <div>
          <label className="block text-white/80 font-medium mb-2">Avg Leaves/Month</label>
          <input
            type="number"
            min="0"
            max="10"
            defaultValue="2"
            className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white placeholder-white/50 focus:outline-none focus:border-blue-400"
          />
        </div>
      </div>

      <div>
        <label className="block text-white/80 font-medium mb-2">Unavailable Time Slots</label>
        <div className="bg-white/5 rounded-lg p-4 border border-white/10">
          <p className="text-white/60 text-sm mb-4">Select time slots when this faculty is not available</p>
          <div className="grid grid-cols-5 gap-2">
            {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'].map(day => (
              <div key={day} className="text-center">
                <h5 className="text-white/80 font-medium mb-2">{day}</h5>
                <div className="space-y-1">
                  {Array.from({length: 8}, (_, i) => i + 1).map(period => (
                    <label key={period} className="flex items-center space-x-2 text-sm">
                      <input type="checkbox" className="rounded" />
                      <span className="text-white/60">Period {period}</span>
                    </label>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="flex justify-end space-x-4">
        <button className="px-6 py-3 bg-white/10 border border-white/20 rounded-lg text-white hover:bg-white/20 transition-colors">
          Save Draft
        </button>
        <button className="px-6 py-3 bg-blue-500 hover:bg-blue-600 rounded-lg text-white font-medium transition-colors">
          Add Faculty
        </button>
      </div>
    </div>
  );
};

// Subject Setup Form Component
export const SubjectSetupForm = () => {
  return (
    <div className="space-y-6">
      <h3 className="text-2xl font-semibold text-white mb-4">Subject Configuration</h3>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <div>
          <label className="block text-white/80 font-medium mb-2">Subject Name</label>
          <input
            type="text"
            className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white placeholder-white/50 focus:outline-none focus:border-blue-400"
            placeholder="e.g., Data Structures"
          />
        </div>
        
        <div>
          <label className="block text-white/80 font-medium mb-2">Subject Code</label>
          <input
            type="text"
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
            defaultValue="4"
            className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white placeholder-white/50 focus:outline-none focus:border-blue-400"
          />
        </div>
        
        <div>
          <label className="block text-white/80 font-medium mb-2">Max Per Day</label>
          <input
            type="number"
            min="1"
            max="4"
            defaultValue="2"
            className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white placeholder-white/50 focus:outline-none focus:border-blue-400"
          />
        </div>
        
        <div>
          <label className="block text-white/80 font-medium mb-2">Duration (minutes)</label>
          <select className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white focus:outline-none focus:border-blue-400">
            <option value="60">60 minutes</option>
            <option value="90">90 minutes</option>
            <option value="120">120 minutes</option>
          </select>
        </div>
        
        <div>
          <label className="block text-white/80 font-medium mb-2">Assigned Faculty</label>
          <select className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white focus:outline-none focus:border-blue-400">
            <option value="">Select Faculty</option>
            <option value="faculty1">Dr. John Smith</option>
            <option value="faculty2">Prof. Jane Doe</option>
          </select>
        </div>
      </div>

      <div className="flex items-center space-x-4">
        <label className="flex items-center space-x-2">
          <input type="checkbox" className="rounded" />
          <span className="text-white/80">Requires Lab</span>
        </label>
        <label className="flex items-center space-x-2">
          <input type="checkbox" className="rounded" />
          <span className="text-white/80">Theory Subject</span>
        </label>
        <label className="flex items-center space-x-2">
          <input type="checkbox" className="rounded" />
          <span className="text-white/80">Practical Subject</span>
        </label>
      </div>

      <div>
        <label className="block text-white/80 font-medium mb-2">Applicable Classes</label>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {['First Year A', 'First Year B', 'Second Year A', 'Second Year B'].map(className => (
            <label key={className} className="flex items-center space-x-2">
              <input type="checkbox" className="rounded" />
              <span className="text-white/70">{className}</span>
            </label>
          ))}
        </div>
      </div>

      <div className="flex justify-end space-x-4">
        <button className="px-6 py-3 bg-white/10 border border-white/20 rounded-lg text-white hover:bg-white/20 transition-colors">
          Save Draft
        </button>
        <button className="px-6 py-3 bg-blue-500 hover:bg-blue-600 rounded-lg text-white font-medium transition-colors">
          Add Subject
        </button>
      </div>
    </div>
  );
};

// Classroom Setup Form Component
export const ClassroomSetupForm = () => {
  return (
    <div className="space-y-6">
      <h3 className="text-2xl font-semibold text-white mb-4">Classrooms & Labs</h3>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div>
          <label className="block text-white/80 font-medium mb-2">Room Name</label>
          <input
            type="text"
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
            className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white placeholder-white/50 focus:outline-none focus:border-blue-400"
            placeholder="60"
          />
        </div>
        
        <div>
          <label className="block text-white/80 font-medium mb-2">Room Type</label>
          <select className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white focus:outline-none focus:border-blue-400">
            <option value="regular">Regular Classroom</option>
            <option value="lab">Laboratory</option>
            <option value="auditorium">Auditorium</option>
            <option value="seminar">Seminar Hall</option>
          </select>
        </div>
        
        <div>
          <label className="block text-white/80 font-medium mb-2">Building</label>
          <input
            type="text"
            className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white placeholder-white/50 focus:outline-none focus:border-blue-400"
            placeholder="Main Building"
          />
        </div>
      </div>

      <div>
        <label className="block text-white/80 font-medium mb-2">Available Equipment</label>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {['Projector', 'Smart Board', 'Audio System', 'Air Conditioning', 'Computers', 'Laboratory Equipment', 'Whiteboard', 'WiFi'].map(equipment => (
            <label key={equipment} className="flex items-center space-x-2">
              <input type="checkbox" className="rounded" />
              <span className="text-white/70">{equipment}</span>
            </label>
          ))}
        </div>
      </div>

      <div>
        <label className="block text-white/80 font-medium mb-2">Unavailable Time Slots</label>
        <div className="bg-white/5 rounded-lg p-4 border border-white/10">
          <p className="text-white/60 text-sm mb-4">Mark time slots when this room is not available (maintenance, events, etc.)</p>
          <div className="grid grid-cols-5 gap-2">
            {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'].map(day => (
              <div key={day} className="text-center">
                <h5 className="text-white/80 font-medium mb-2">{day}</h5>
                <div className="space-y-1">
                  {Array.from({length: 8}, (_, i) => i + 1).map(period => (
                    <label key={period} className="flex items-center space-x-2 text-sm">
                      <input type="checkbox" className="rounded" />
                      <span className="text-white/60">Period {period}</span>
                    </label>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="flex justify-end space-x-4">
        <button className="px-6 py-3 bg-white/10 border border-white/20 rounded-lg text-white hover:bg-white/20 transition-colors">
          Save Draft
        </button>
        <button className="px-6 py-3 bg-blue-500 hover:bg-blue-600 rounded-lg text-white font-medium transition-colors">
          Add Classroom
        </button>
      </div>
    </div>
  );
};