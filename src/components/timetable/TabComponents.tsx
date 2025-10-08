// Configure Constraints Tab Component
import { useState, useEffect } from 'react';
import { PlayIcon, ClockIcon, CheckCircleIcon, DocumentArrowDownIcon, TableCellsIcon } from '@heroicons/react/24/outline';
import { TimetableGenerator, createGenerationConfig } from '@/lib/timetable-generator';
import { timetableService } from '@/lib/timetable-service';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';

export const ConfigureConstraintsTab = () => {
  const [constraints, setConstraints] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);

  useEffect(() => {
    loadConstraints();
  }, []);

  const loadConstraints = async () => {
    setLoading(true);
    const data = await timetableService.getConstraints();
    setConstraints(data);
    setLoading(false);
  };

  const toggleConstraint = async (constraintId: string, currentState: boolean) => {
    const success = await timetableService.updateConstraint(constraintId, {
      isActive: !currentState
    } as any);

    if (success) {
      setMessage({ type: 'success', text: 'Constraint updated successfully!' });
      loadConstraints();
    } else {
      setMessage({ type: 'error', text: 'Failed to update constraint' });
    }
  };

  return (
    <div className="space-y-6">
      {message && (
        <div className={`p-4 rounded-lg ${message.type === 'success' ? 'bg-green-500/20 text-green-200' : 'bg-red-500/20 text-red-200'}`}>
          {message.text}
        </div>
      )}

      <div className="bg-white/10 backdrop-blur-md rounded-xl p-6 border border-white/20">
        <h3 className="text-2xl font-semibold text-white mb-6">Constraint Configuration</h3>
        
        {loading ? (
          <div className="text-center py-8 text-white/60">Loading constraints...</div>
        ) : (
          <div className="space-y-4">
            {constraints.map(constraint => (
              <div key={constraint.id} className="flex items-center justify-between p-4 bg-white/5 rounded-lg border border-white/10">
                <div className="flex-1">
                  <div className="flex items-center space-x-3 mb-2">
                    <h4 className="text-white font-medium">{constraint.type}</h4>
                    <span className={`px-2 py-1 rounded text-xs font-medium ${
                      constraint.priority === 'high' ? 'bg-red-500/20 text-red-200' :
                      constraint.priority === 'medium' ? 'bg-yellow-500/20 text-yellow-200' :
                      'bg-green-500/20 text-green-200'
                    }`}>
                      {constraint.priority.charAt(0).toUpperCase() + constraint.priority.slice(1)} Priority
                    </span>
                  </div>
                  <p className="text-white/70 text-sm">{constraint.description}</p>
                </div>
                <div className="flex items-center space-x-4">
                  <label className="flex items-center">
                    <input 
                      type="checkbox" 
                      checked={constraint.isActive}
                      onChange={() => toggleConstraint(constraint.id, constraint.isActive)}
                      className="rounded"
                    />
                    <span className="ml-2 text-white/70">Enabled</span>
                  </label>
                </div>
              </div>
            ))}
          </div>
        )}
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
export const GenerateTimetableTab = () => {
  const [isGenerating, setIsGenerating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);
  const [generationConfig, setGenerationConfig] = useState({
    departmentId: '',
    semester: '',
    academicYear: '2024-2025'
  });
  const [departments, setDepartments] = useState<any[]>([]);
  const [generatedTimetables, setGeneratedTimetables] = useState<any[]>([]);

  useEffect(() => {
    loadDepartments();
  }, []);

  const loadDepartments = async () => {
    const deps = await timetableService.getDepartments();
    setDepartments(deps);
  };

  const handleGenerate = async () => {
    if (!generationConfig.departmentId || !generationConfig.semester) {
      setMessage({ type: 'error', text: 'Please select department and semester' });
      return;
    }

    setIsGenerating(true);
    setProgress(0);
    setMessage(null);

    try {
      // Create generation config
      const config = createGenerationConfig(
        generationConfig.departmentId,
        generationConfig.semester,
        generationConfig.academicYear
      );

      // Initialize generator
      const generator = new TimetableGenerator(config);
      
      setProgress(20);
      
      // Load data
      await generator.loadData();
      setProgress(40);
      
      // Generate timetables
      const timetables = await generator.generateTimetable();
      setProgress(80);
      
      // Save to database
      if (timetables.length > 0) {
        const savedTimetables = [];
        for (const timetable of timetables) {
          const saved = await timetableService.createTimetable(timetable);
          if (saved) {
            savedTimetables.push(saved);
          }
        }
        
        setGeneratedTimetables(savedTimetables);
        setProgress(100);
        setMessage({ 
          type: 'success', 
          text: `Successfully generated ${savedTimetables.length} timetable option(s)!` 
        });
      } else {
        setMessage({ type: 'error', text: 'Failed to generate timetables' });
      }
    } catch (error) {
      console.error('Generation error:', error);
      setMessage({ 
        type: 'error', 
        text: `Error: ${error instanceof Error ? error.message : 'Unknown error'}` 
      });
    }
    
    setTimeout(() => setIsGenerating(false), 1000);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white/10 backdrop-blur-md rounded-xl p-6 border border-white/20">
        <h3 className="text-2xl font-semibold text-white mb-6">Generate Optimized Timetable</h3>
        
        {message && (
          <div className={`p-4 rounded-lg mb-6 ${message.type === 'success' ? 'bg-green-500/20 text-green-200' : 'bg-red-500/20 text-red-200'}`}>
            {message.text}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          <div>
            <label className="block text-white/80 font-medium mb-2">Department</label>
            <select 
              value={generationConfig.departmentId}
              onChange={(e) => setGenerationConfig({...generationConfig, departmentId: e.target.value})}
              className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white [&>option]:bg-gray-800 [&>option]:text-white"
            >
              <option value="" className="bg-gray-800 text-white">Select Department</option>
              {departments.map(dept => (
                <option key={dept.id} value={dept.id} className="bg-gray-800 text-white">{dept.name}</option>
              ))}
            </select>
          </div>
          
          <div>
            <label className="block text-white/80 font-medium mb-2">Semester</label>
            <select 
              value={generationConfig.semester}
              onChange={(e) => setGenerationConfig({...generationConfig, semester: e.target.value})}
              className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white [&>option]:bg-gray-800 [&>option]:text-white"
            >
              <option value="" className="bg-gray-800 text-white">Select Semester</option>
              <option value="odd-2024" className="bg-gray-800 text-white">Odd Semester 2024</option>
              <option value="even-2024" className="bg-gray-800 text-white">Even Semester 2024</option>
              <option value="odd-2025" className="bg-gray-800 text-white">Odd Semester 2025</option>
              <option value="even-2025" className="bg-gray-800 text-white">Even Semester 2025</option>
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
              <p className="text-white/60 text-sm mt-2">{Math.round(progress)}% Complete</p>
            </div>
          </div>
        ) : (
          <div className="text-center">
            <button 
              onClick={handleGenerate}
              disabled={!generationConfig.departmentId || !generationConfig.semester}
              className="flex items-center space-x-3 px-8 py-4 bg-gradient-to-r from-blue-500 to-purple-600 text-white font-semibold rounded-xl hover:from-blue-600 hover:to-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 mx-auto"
            >
              <PlayIcon className="h-5 w-5" />
              <span>Generate Timetable</span>
            </button>
          </div>
        )}
      </div>

      {generatedTimetables.length > 0 && (
        <div className="bg-white/10 backdrop-blur-md rounded-xl p-6 border border-white/20">
          <h3 className="text-xl font-semibold text-white mb-4">Generated Options</h3>
          <p className="text-white/60 text-sm mb-4">
            {generatedTimetables.length} timetable option(s) generated. Go to "View & Manage" tab to view and approve.
          </p>
          <div className="space-y-3">
            {generatedTimetables.map((timetable, index) => (
              <div key={timetable.id} className="flex items-center justify-between p-4 bg-white/5 rounded-lg border border-white/10">
                <div>
                  <h4 className="text-white font-medium">{timetable.name}</h4>
                  <p className="text-white/60 text-sm">
                    Score: {timetable.optimizationScore?.toFixed(1) || 0}% | 
                    Entries: {timetable.entries?.length || 0} | 
                    Conflicts: {timetable.conflicts?.length || 0}
                  </p>
                </div>
                <div className="flex space-x-2">
                  <button 
                    onClick={() => window.location.hash = '#view'}
                    className="px-4 py-2 bg-blue-500 hover:bg-blue-600 rounded-lg text-white text-sm"
                  >
                    View in Manage Tab
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

// View & Manage Tab Component
export const ViewManageTab = () => {
  const [timetables, setTimetables] = useState<any[]>([]);
  const [selectedTimetable, setSelectedTimetable] = useState<any>(null);
  const [timetableView, setTimetableView] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);
  const [subjects, setSubjects] = useState<any[]>([]);
  const [faculties, setFaculties] = useState<any[]>([]);
  const [classrooms, setClassrooms] = useState<any[]>([]);

  useEffect(() => {
    loadTimetables();
    loadReferenceData();
  }, []);

  const loadTimetables = async () => {
    setLoading(true);
    const data = await timetableService.getTimetables();
    setTimetables(data);
    setLoading(false);
  };

  const loadReferenceData = async () => {
    const [subjectsData, facultiesData, classroomsData] = await Promise.all([
      timetableService.getSubjects(),
      timetableService.getFaculties(),
      timetableService.getClassrooms()
    ]);
    setSubjects(subjectsData);
    setFaculties(facultiesData);
    setClassrooms(classroomsData);
  };

  const handleViewTimetable = async (timetable: any) => {
    setSelectedTimetable(timetable);
    setLoading(true);
    
    // Get timetable entries
    const entries = await timetableService.getTimetableEntries(timetable.id);
    
    // Transform entries into a grid view
    const grid = transformToGrid(entries);
    setTimetableView(grid);
    setLoading(false);
  };

  const transformToGrid = (entries: any[]) => {
    console.log('Transforming entries:', entries.length, 'entries');
    console.log('Sample entry:', entries[0]);
    
    const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'];
    
    // Extract unique periods from entries
    const periodsSet = new Set<string>();
    entries.forEach(entry => {
      if (entry.time_slot?.startTime && entry.time_slot?.endTime) {
        periodsSet.add(`${entry.time_slot.startTime}-${entry.time_slot.endTime}`);
      }
    });
    const periods = Array.from(periodsSet).sort();
    
    console.log('Found periods:', periods);
    
    const grid: any = {};
    periods.forEach(period => {
      grid[period] = {};
      days.forEach(day => {
        grid[period][day] = null;
      });
    });

    entries.forEach(entry => {
      const day = entry.time_slot?.day?.toLowerCase();
      const startTime = entry.time_slot?.startTime;
      const endTime = entry.time_slot?.endTime;
      const period = `${startTime}-${endTime}`;
      
      if (grid[period] && day && days.includes(day)) {
        const subject = subjects.find(s => s.id === entry.subject_id);
        const classroom = classrooms.find(c => c.id === entry.classroom_id);
        const faculty = faculties.find(f => f.id === entry.faculty_id);
        
        console.log('Placing:', subject?.name, 'on', day, 'at', period);
        
        // If slot already has content, append to it (for multiple classes in same slot)
        if (grid[period][day]) {
          grid[period][day] = {
            ...grid[period][day],
            subject: grid[period][day].subject + ' / ' + (subject?.name || 'Unknown'),
            subjectCode: grid[period][day].subjectCode + ' / ' + (subject?.code || ''),
          };
        } else {
          grid[period][day] = {
            subject: subject?.name || 'Unknown Subject',
            subjectCode: subject?.code || 'N/A',
            classroom: classroom?.name || 'TBA',
            faculty: faculty?.name || 'TBA',
            isSpecialSlot: entry.is_special_slot || false
          };
        }
      }
    });

    console.log('Grid created with', periods.length, 'periods');
    return { periods, days, grid };
  };

  const handleApproveTimetable = async (timetableId: string) => {
    const success = await timetableService.approveTimetable(timetableId, 'admin');
    if (success) {
      setMessage({ type: 'success', text: 'Timetable approved successfully!' });
      loadTimetables();
    } else {
      setMessage({ type: 'error', text: 'Failed to approve timetable' });
    }
  };

  const handleExportPDF = async () => {
    if (!selectedTimetable || !timetableView) return;
    
    try {
      setMessage({ type: 'success', text: 'Generating PDF...' });
      
      const doc = new jsPDF('l', 'mm', 'a4'); // Landscape orientation
      
      // Add title
      doc.setFontSize(18);
      doc.text(`Timetable: ${selectedTimetable.name}`, 15, 15);
      
      doc.setFontSize(12);
      doc.text(`${selectedTimetable.semester} - ${selectedTimetable.academicYear}`, 15, 22);
      doc.text(`Score: ${selectedTimetable.optimizationScore?.toFixed(1)}% | Status: ${selectedTimetable.isApproved ? 'Approved' : 'Draft'}`, 15, 28);
      
      // Prepare table data
      const tableHeaders = ['Time', ...timetableView.days.map((d: string) => d.charAt(0).toUpperCase() + d.slice(1))];
      const tableData = timetableView.periods.map((period: string) => {
        const row = [period];
        timetableView.days.forEach((day: string) => {
          const cell = timetableView.grid[period][day];
          if (cell) {
            row.push(`${cell.subject}\n${cell.subjectCode}\n${cell.classroom}\n${cell.faculty}`);
          } else {
            row.push('-');
          }
        });
        return row;
      });
      
      // Add table
      autoTable(doc, {
        startY: 35,
        head: [tableHeaders],
        body: tableData,
        theme: 'grid',
        styles: { fontSize: 8, cellPadding: 3 },
        headStyles: { fillColor: [59, 130, 246], fontStyle: 'bold' },
        columnStyles: {
          0: { cellWidth: 25, fontStyle: 'bold' }
        }
      });
      
      // Add conflicts if any
      if (selectedTimetable.conflicts && selectedTimetable.conflicts.length > 0) {
        const finalY = (doc as any).lastAutoTable.finalY || 35;
        doc.setFontSize(14);
        doc.text('Conflicts:', 15, finalY + 10);
        
        doc.setFontSize(9);
        selectedTimetable.conflicts.forEach((conflict: any, index: number) => {
          const yPos = finalY + 17 + (index * 6);
          doc.text(`${index + 1}. [${conflict.severity.toUpperCase()}] ${conflict.description}`, 15, yPos);
        });
      }
      
      // Save PDF
      doc.save(`timetable-${selectedTimetable.name.replace(/\s+/g, '-')}.pdf`);
      setMessage({ type: 'success', text: 'PDF downloaded successfully!' });
    } catch (error) {
      console.error('PDF export error:', error);
      setMessage({ type: 'error', text: 'Failed to generate PDF' });
    }
  };

  const handleExportExcel = async () => {
    if (!selectedTimetable || !timetableView) return;
    
    try {
      setMessage({ type: 'success', text: 'Generating Excel...' });
      
      // Create workbook
      const wb = XLSX.utils.book_new();
      
      // Prepare timetable data
      const wsData: any[][] = [];
      
      // Add header info
      wsData.push([`Timetable: ${selectedTimetable.name}`]);
      wsData.push([`${selectedTimetable.semester} - ${selectedTimetable.academicYear}`]);
      wsData.push([`Score: ${selectedTimetable.optimizationScore?.toFixed(1)}% | Status: ${selectedTimetable.isApproved ? 'Approved' : 'Draft'}`]);
      wsData.push([]); // Empty row
      
      // Add table headers
      wsData.push(['Time', ...timetableView.days.map((d: string) => d.charAt(0).toUpperCase() + d.slice(1))]);
      
      // Add table data
      timetableView.periods.forEach((period: string) => {
        const row = [period];
        timetableView.days.forEach((day: string) => {
          const cell = timetableView.grid[period][day];
          if (cell) {
            row.push(`${cell.subject}\n${cell.subjectCode}\n${cell.classroom}\n${cell.faculty}`);
          } else {
            row.push('-');
          }
        });
        wsData.push(row);
      });
      
      // Add conflicts if any
      if (selectedTimetable.conflicts && selectedTimetable.conflicts.length > 0) {
        wsData.push([]); // Empty row
        wsData.push(['Conflicts']);
        selectedTimetable.conflicts.forEach((conflict: any, index: number) => {
          wsData.push([`${index + 1}. [${conflict.severity.toUpperCase()}] ${conflict.description}`]);
        });
      }
      
      // Create worksheet
      const ws = XLSX.utils.aoa_to_sheet(wsData);
      
      // Set column widths
      ws['!cols'] = [
        { wch: 15 }, // Time column
        ...timetableView.days.map(() => ({ wch: 25 }))
      ];
      
      // Add worksheet to workbook
      XLSX.utils.book_append_sheet(wb, ws, 'Timetable');
      
      // Save file
      XLSX.writeFile(wb, `timetable-${selectedTimetable.name.replace(/\s+/g, '-')}.xlsx`);
      setMessage({ type: 'success', text: 'Excel downloaded successfully!' });
    } catch (error) {
      console.error('Excel export error:', error);
      setMessage({ type: 'error', text: 'Failed to generate Excel' });
    }
  };

  return (
    <div className="space-y-6">
      {message && (
        <div className={`p-4 rounded-lg ${message.type === 'success' ? 'bg-green-500/20 text-green-200' : 'bg-red-500/20 text-red-200'}`}>
          {message.text}
        </div>
      )}

      {/* Timetable List */}
      <div className="bg-white/10 backdrop-blur-md rounded-xl p-6 border border-white/20">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-2xl font-semibold text-white">Generated Timetables</h3>
          <button 
            onClick={loadTimetables}
            className="px-4 py-2 bg-blue-500 hover:bg-blue-600 rounded-lg text-white text-sm"
          >
            Refresh
          </button>
        </div>
        
        {loading && !selectedTimetable ? (
          <div className="text-center py-8 text-white/60">Loading timetables...</div>
        ) : timetables.length === 0 ? (
          <div className="text-center py-8 text-white/60">
            <TableCellsIcon className="h-12 w-12 mx-auto mb-3 opacity-50" />
            <p>No timetables generated yet. Go to Generate tab to create one.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {timetables.map(timetable => (
              <div key={timetable.id} className="flex items-center justify-between p-4 bg-white/5 rounded-lg border border-white/10">
                <div className="flex-1">
                  <div className="flex items-center space-x-3 mb-2">
                    <h4 className="text-white font-medium">{timetable.name}</h4>
                    <span className={`px-2 py-1 rounded text-xs font-medium ${
                      timetable.isApproved ? 'bg-green-500/20 text-green-200' : 'bg-yellow-500/20 text-yellow-200'
                    }`}>
                      {timetable.isApproved ? 'Approved' : 'Draft'}
                    </span>
                    {timetable.isLocked && (
                      <span className="px-2 py-1 rounded text-xs bg-blue-500/20 text-blue-200">
                        Locked
                      </span>
                    )}
                    {timetable.conflicts && timetable.conflicts.length > 0 && (
                      <span className="px-2 py-1 rounded text-xs bg-red-500/20 text-red-200">
                        {timetable.conflicts.length} conflicts
                      </span>
                    )}
                  </div>
                  <div className="flex items-center space-x-4 text-sm text-white/70">
                    <span>{timetable.semester} - {timetable.academicYear}</span>
                    <span>Score: {timetable.optimizationScore?.toFixed(1) || 0}%</span>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <button 
                    onClick={() => handleViewTimetable(timetable)}
                    className="px-3 py-1 text-blue-400 hover:text-blue-300 text-sm"
                  >
                    View
                  </button>
                  {!timetable.isApproved && (
                    <button 
                      onClick={() => handleApproveTimetable(timetable.id)}
                      className="px-3 py-1 flex items-center space-x-1 text-green-400 hover:text-green-300 text-sm"
                    >
                      <CheckCircleIcon className="h-4 w-4" />
                      <span>Approve</span>
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Timetable View */}
      {selectedTimetable && timetableView && (
        <div className="bg-white/10 backdrop-blur-md rounded-xl p-6 border border-white/20">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-semibold text-white flex items-center">
              <ClockIcon className="h-6 w-6 mr-2" />
              {selectedTimetable.name}
            </h3>
            <div className="flex space-x-2">
              <button 
                onClick={handleExportPDF}
                className="px-4 py-2 bg-blue-500 hover:bg-blue-600 rounded-lg text-white text-sm flex items-center space-x-2"
              >
                <DocumentArrowDownIcon className="h-4 w-4" />
                <span>Download PDF</span>
              </button>
              <button 
                onClick={handleExportExcel}
                className="px-4 py-2 bg-green-500 hover:bg-green-600 rounded-lg text-white text-sm flex items-center space-x-2"
              >
                <TableCellsIcon className="h-4 w-4" />
                <span>Export Excel</span>
              </button>
              <button 
                onClick={() => {
                  setSelectedTimetable(null);
                  setTimetableView(null);
                }}
                className="px-4 py-2 bg-white/10 hover:bg-white/20 rounded-lg text-white text-sm"
              >
                Close
              </button>
            </div>
          </div>
          
          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr className="border-b border-white/20">
                  <th className="text-white font-semibold p-3 text-left">Time</th>
                  {timetableView.days.map((day: string) => (
                    <th key={day} className="text-white font-semibold p-3 text-center capitalize">
                      {day}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {timetableView.periods.map((period: string) => (
                  <tr key={period} className="border-b border-white/10 hover:bg-white/5">
                    <td className="text-white/80 p-3 font-medium whitespace-nowrap">{period}</td>
                    {timetableView.days.map((day: string) => {
                      const cell = timetableView.grid[period][day];
                      return (
                        <td key={day} className="p-2 text-center">
                          {cell ? (
                            <div className={`rounded-lg p-2 ${cell.isSpecialSlot ? 'bg-orange-500/20' : 'bg-blue-500/20'}`}>
                              <div className="text-white font-medium text-sm">{cell.subject}</div>
                              {cell.subjectCode && (
                                <div className="text-white/60 text-xs">{cell.subjectCode}</div>
                              )}
                              {cell.classroom && (
                                <div className="text-white/50 text-xs mt-1">{cell.classroom}</div>
                              )}
                              {cell.faculty && (
                                <div className="text-white/40 text-xs">{cell.faculty}</div>
                              )}
                            </div>
                          ) : (
                            <div className="text-white/30 text-xs">-</div>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};