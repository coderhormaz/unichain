// Configure Constraints Tab Component
import { useState } from 'react';

export const ConfigureConstraintsTab = () => {
  const [constraints, setConstraints] = useState([
    { id: 1, name: 'No Faculty Double Booking', description: 'Faculty cannot be in two places at once', enabled: true, priority: 'High' },
    { id: 2, name: 'No Classroom Overlap', description: 'One classroom, one class at a time', enabled: true, priority: 'High' },
    { id: 3, name: 'Lunch Break', description: 'Mandatory lunch break between 12:00-14:00', enabled: true, priority: 'Medium' },
    { id: 4, name: 'Max Classes Per Day', description: 'Limit maximum classes per day for faculty and students', enabled: true, priority: 'Medium' },
    { id: 5, name: 'Lab Parallel Batches', description: 'Schedule practical batches in parallel when possible', enabled: false, priority: 'Low' },
  ]);

  const toggleConstraint = (id: number) => {
    setConstraints(constraints.map(constraint => 
      constraint.id === id 
        ? { ...constraint, enabled: !constraint.enabled }
        : constraint
    ));
  };

  return (
    <div className="space-y-6">
      <div className="bg-white/10 backdrop-blur-md rounded-xl p-6 border border-white/20">
        <h3 className="text-2xl font-semibold text-white mb-6">Constraint Configuration</h3>
        
        <div className="space-y-4">
          {constraints.map(constraint => (
            <div key={constraint.id} className="flex items-center justify-between p-4 bg-white/5 rounded-lg border border-white/10">
              <div className="flex-1">
                <div className="flex items-center space-x-3 mb-2">
                  <h4 className="text-white font-medium">{constraint.name}</h4>
                  <span className={`px-2 py-1 rounded text-xs font-medium ${
                    constraint.priority === 'High' ? 'bg-red-500/20 text-red-200' :
                    constraint.priority === 'Medium' ? 'bg-yellow-500/20 text-yellow-200' :
                    'bg-green-500/20 text-green-200'
                  }`}>
                    {constraint.priority} Priority
                  </span>
                </div>
                <p className="text-white/70 text-sm">{constraint.description}</p>
              </div>
              <div className="flex items-center space-x-4">
                <button className="text-blue-400 hover:text-blue-300 text-sm">Configure</button>
                <label className="flex items-center">
                  <input 
                    type="checkbox" 
                    checked={constraint.enabled}
                    onChange={() => toggleConstraint(constraint.id)}
                    className="rounded"
                  />
                  <span className="ml-2 text-white/70">Enabled</span>
                </label>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-white/10 backdrop-blur-md rounded-xl p-6 border border-white/20">
        <h3 className="text-xl font-semibold text-white mb-4">Special Time Slots</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-white/80 font-medium mb-2">Lunch Break</label>
            <div className="flex space-x-2">
              <input 
                type="time" 
                defaultValue="12:00"
                className="bg-white/10 border border-white/20 rounded px-3 py-2 text-white"
              />
              <span className="text-white/60 py-2">to</span>
              <input 
                type="time" 
                defaultValue="13:00"
                className="bg-white/10 border border-white/20 rounded px-3 py-2 text-white"
              />
            </div>
          </div>
          
          <div>
            <label className="block text-white/80 font-medium mb-2">Assembly Time</label>
            <div className="flex space-x-2">
              <select className="bg-white/10 border border-white/20 rounded px-3 py-2 text-white">
                <option value="monday">Monday</option>
                <option value="friday">Friday</option>
              </select>
              <input 
                type="time" 
                defaultValue="08:00"
                className="bg-white/10 border border-white/20 rounded px-3 py-2 text-white"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// Generate Timetable Tab Component
import { PlayIcon } from '@heroicons/react/24/outline';

export const GenerateTimetableTab = () => {
  const [isGenerating, setIsGenerating] = useState(false);
  const [progress, setProgress] = useState(0);

  return (
    <div className="space-y-6">
      <div className="bg-white/10 backdrop-blur-md rounded-xl p-6 border border-white/20">
        <h3 className="text-2xl font-semibold text-white mb-6">Generate Optimized Timetable</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          <div>
            <label className="block text-white/80 font-medium mb-2">Department</label>
            <select className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white">
              <option value="">Select Department</option>
              <option value="cse">Computer Science & Engineering</option>
              <option value="ece">Electronics & Communication</option>
            </select>
          </div>
          
          <div>
            <label className="block text-white/80 font-medium mb-2">Semester</label>
            <select className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white">
              <option value="">Select Semester</option>
              <option value="odd-2024">Odd Semester 2024</option>
              <option value="even-2024">Even Semester 2024</option>
            </select>
          </div>
        </div>

        <div className="space-y-4 mb-6">
          <h4 className="text-lg font-medium text-white">Generation Options</h4>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <label className="flex items-center space-x-3 p-4 bg-white/5 rounded-lg border border-white/10">
              <input type="checkbox" defaultChecked className="rounded" />
              <div>
                <div className="text-white font-medium">Minimize Gaps</div>
                <div className="text-white/60 text-sm">Reduce free periods for students</div>
              </div>
            </label>
            
            <label className="flex items-center space-x-3 p-4 bg-white/5 rounded-lg border border-white/10">
              <input type="checkbox" defaultChecked className="rounded" />
              <div>
                <div className="text-white font-medium">Balance Faculty Load</div>
                <div className="text-white/60 text-sm">Distribute classes evenly</div>
              </div>
            </label>
            
            <label className="flex items-center space-x-3 p-4 bg-white/5 rounded-lg border border-white/10">
              <input type="checkbox" className="rounded" />
              <div>
                <div className="text-white font-medium">Maximize Lab Utilization</div>
                <div className="text-white/60 text-sm">Optimize lab resource usage</div>
              </div>
            </label>
          </div>
        </div>

        {isGenerating ? (
          <div className="text-center py-8">
            <div className="mb-4">
              <div className="w-16 h-16 mx-auto mb-4 relative">
                <div className="absolute inset-0 border-4 border-white/20 rounded-full"></div>
                <div className="absolute inset-0 border-4 border-blue-500 rounded-full border-t-transparent animate-spin"></div>
              </div>
              <h4 className="text-xl font-semibold text-white mb-2">Generating Timetable</h4>
              <p className="text-white/70">This may take a few minutes...</p>
            </div>
            
            <div className="max-w-md mx-auto mb-4">
              <div className="bg-white/10 rounded-full h-2">
                <div 
                  className="bg-blue-500 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${progress}%` }}
                ></div>
              </div>
              <p className="text-white/60 text-sm mt-2">{progress}% Complete</p>
            </div>
          </div>
        ) : (
          <div className="text-center">
            <button 
              onClick={() => {
                setIsGenerating(true);
                // Simulate progress
                let currentProgress = 0;
                const interval = setInterval(() => {
                  currentProgress += Math.random() * 10;
                  if (currentProgress >= 100) {
                    currentProgress = 100;
                    clearInterval(interval);
                    setTimeout(() => setIsGenerating(false), 1000);
                  }
                  setProgress(Math.min(currentProgress, 100));
                }, 500);
              }}
              className="flex items-center space-x-3 px-8 py-4 bg-gradient-to-r from-blue-500 to-purple-600 text-white font-semibold rounded-xl hover:from-blue-600 hover:to-purple-700 transition-all duration-300 mx-auto"
            >
              <PlayIcon className="h-5 w-5" />
              <span>Generate Timetable</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

// View & Manage Tab Component
import { ClockIcon } from '@heroicons/react/24/outline';

export const ViewManageTab = () => {
  const sampleTimetables = [
    { id: 1, name: 'CSE Odd Semester 2024', department: 'Computer Science', status: 'approved', score: 98.5, conflicts: 0 },
    { id: 2, name: 'ECE Even Semester 2024', department: 'Electronics', status: 'draft', score: 95.2, conflicts: 2 },
    { id: 3, name: 'ME Odd Semester 2024', department: 'Mechanical', status: 'generating', score: 0, conflicts: 0 },
  ];

  const sampleTimetable = [
    { time: "08:00-09:00", mon: "Math - A101", tue: "Physics - L201", wed: "Chemistry - L301", thu: "English - A102", fri: "Math - A101" },
    { time: "09:00-10:00", mon: "Physics - L201", tue: "Math - A101", wed: "English - A102", thu: "Chemistry - L301", fri: "Physics - L201" },
    { time: "10:00-11:00", mon: "Chemistry - L301", tue: "English - A102", wed: "Math - A101", thu: "Physics - L201", fri: "Chemistry - L301" },
    { time: "11:00-12:00", mon: "English - A102", tue: "Chemistry - L301", wed: "Physics - L201", thu: "Math - A101", fri: "English - A102" },
    { time: "12:00-13:00", mon: "Lunch Break", tue: "Lunch Break", wed: "Lunch Break", thu: "Lunch Break", fri: "Lunch Break" },
    { time: "13:00-14:00", mon: "Lab - L401", tue: "Lab - L402", wed: "Lab - L403", thu: "Lab - L404", fri: "Free" },
    { time: "14:00-15:00", mon: "Lab - L401", tue: "Lab - L402", wed: "Lab - L403", thu: "Lab - L404", fri: "Free" },
  ];

  return (
    <div className="space-y-6">
      {/* Timetable List */}
      <div className="bg-white/10 backdrop-blur-md rounded-xl p-6 border border-white/20">
        <h3 className="text-2xl font-semibold text-white mb-6">Generated Timetables</h3>
        
        <div className="space-y-4">
          {sampleTimetables.map(timetable => (
            <div key={timetable.id} className="flex items-center justify-between p-4 bg-white/5 rounded-lg border border-white/10">
              <div className="flex-1">
                <div className="flex items-center space-x-3 mb-2">
                  <h4 className="text-white font-medium">{timetable.name}</h4>
                  <span className={`px-2 py-1 rounded text-xs font-medium ${
                    timetable.status === 'approved' ? 'bg-green-500/20 text-green-200' :
                    timetable.status === 'draft' ? 'bg-yellow-500/20 text-yellow-200' :
                    'bg-blue-500/20 text-blue-200'
                  }`}>
                    {timetable.status === 'approved' ? 'Approved' : 
                     timetable.status === 'draft' ? 'Draft' : 'Generating'}
                  </span>
                  {timetable.conflicts > 0 && (
                    <span className="px-2 py-1 rounded text-xs bg-red-500/20 text-red-200">
                      {timetable.conflicts} conflicts
                    </span>
                  )}
                </div>
                <div className="flex items-center space-x-4 text-sm text-white/70">
                  <span>{timetable.department}</span>
                  {timetable.score > 0 && <span>Score: {timetable.score}%</span>}
                </div>
              </div>
              <div className="flex items-center space-x-2">
                <button className="px-3 py-1 text-blue-400 hover:text-blue-300 text-sm">View</button>
                <button className="px-3 py-1 text-green-400 hover:text-green-300 text-sm">Export</button>
                {timetable.status === 'draft' && (
                  <button className="px-3 py-1 text-purple-400 hover:text-purple-300 text-sm">Approve</button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Sample Timetable View */}
      <div className="bg-white/10 backdrop-blur-md rounded-xl p-6 border border-white/20">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-xl font-semibold text-white flex items-center">
            <ClockIcon className="h-6 w-6 mr-2" />
            CSE First Year - Division A
          </h3>
          <div className="flex space-x-2">
            <button className="px-4 py-2 bg-blue-500 hover:bg-blue-600 rounded-lg text-white text-sm">
              Download PDF
            </button>
            <button className="px-4 py-2 bg-green-500 hover:bg-green-600 rounded-lg text-white text-sm">
              Export Excel
            </button>
          </div>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr className="border-b border-white/20">
                <th className="text-white font-semibold p-3 text-left">Time</th>
                <th className="text-white font-semibold p-3 text-center">Monday</th>
                <th className="text-white font-semibold p-3 text-center">Tuesday</th>
                <th className="text-white font-semibold p-3 text-center">Wednesday</th>
                <th className="text-white font-semibold p-3 text-center">Thursday</th>
                <th className="text-white font-semibold p-3 text-center">Friday</th>
              </tr>
            </thead>
            <tbody>
              {sampleTimetable.map((row, index) => (
                <tr key={index} className="border-b border-white/10 hover:bg-white/5">
                  <td className="text-white/80 p-3 font-medium">{row.time}</td>
                  <td className="text-white/70 p-3 text-center text-sm">{row.mon}</td>
                  <td className="text-white/70 p-3 text-center text-sm">{row.tue}</td>
                  <td className="text-white/70 p-3 text-center text-sm">{row.wed}</td>
                  <td className="text-white/70 p-3 text-center text-sm">{row.thu}</td>
                  <td className="text-white/70 p-3 text-center text-sm">{row.fri}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};