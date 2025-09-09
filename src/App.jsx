import { useState, useEffect } from 'react'
import './App.css'

function App() {
  const [students, setStudents] = useState([
    { id: 1, name: 'John Doe', rollNumber: '001', present: false },
    { id: 2, name: 'Jane Smith', rollNumber: '002', present: false },
    { id: 3, name: 'Mike Johnson', rollNumber: '003', present: false },
    { id: 4, name: 'Sarah Wilson', rollNumber: '004', present: false },
    { id: 5, name: 'David Brown', rollNumber: '005', present: false }
  ])
  
  const [attendanceDate, setAttendanceDate] = useState(new Date().toISOString().split('T')[0])
  const [attendanceRecords, setAttendanceRecords] = useState([])
  const [showAddStudent, setShowAddStudent] = useState(false)
  const [newStudent, setNewStudent] = useState({ name: '', rollNumber: '' })

  // Auth state (common login for student and teacher)
  const [currentUser, setCurrentUser] = useState(null) // { role: 'student'|'teacher', id: string }
  const [loginRole, setLoginRole] = useState('student')
  const [loginUserId, setLoginUserId] = useState('')
  const [loginPassword, setLoginPassword] = useState('')

  // Teacher edit modal state (kept but not used when read-only)
  const [showEditStudent, setShowEditStudent] = useState(false)
  const [editStudent, setEditStudent] = useState({ id: null, name: '', rollNumber: '' })

  // Load students from localStorage
  useEffect(() => {
    const savedStudents = localStorage.getItem('students')
    if (savedStudents) {
      try {
        const parsed = JSON.parse(savedStudents)
        if (Array.isArray(parsed) && parsed.length) {
          setStudents(parsed.map(s => ({ ...s, present: false })))
        }
      } catch {}
    }
  }, [])

  // Persist students to localStorage
  useEffect(() => {
    const toSave = students.map(({ id, name, rollNumber }) => ({ id, name, rollNumber }))
    localStorage.setItem('students', JSON.stringify(toSave))
  }, [students])

  // Helpers for demo September data
  const getThisYear = () => new Date().getFullYear()
  const formatDate = (y, m, d) => `${y}-${String(m).padStart(2,'0')}-${String(d).padStart(2,'0')}`
  const formatHumanDate = (iso) => {
    const dt = new Date(iso)
    return dt.toLocaleDateString(undefined, { day: '2-digit', month: 'short', weekday: 'short' })
  }

  const ensureSeptemberDemoRecords = (existing) => {
    const year = getThisYear()
    const month = 9 // September
    const existingSep = existing.filter(r => r.date.startsWith(`${year}-09-`))
    if (existingSep.length >= 10) return existing

    const holidays = new Set([
      formatDate(year, 9, 5), // Eid
      formatDate(year, 9, 7), // Sunday
    ])

    const today = new Date()
    const lastDay = month === (today.getMonth()+1) && today.getFullYear() === year ? today.getDate() : 15

    const generated = []
    for (let day = 1; day <= lastDay; day++) {
      const date = formatDate(year, 9, day)
      if (holidays.has(date)) continue
      const studentsForDay = students.map(s => ({
        id: s.id,
        name: s.name,
        rollNumber: s.rollNumber,
        present: ((s.id + day) % 3) !== 0
      }))
      generated.push({ date, students: studentsForDay })
    }

    const merged = [...existing]
    generated.forEach(rec => {
      if (!merged.some(r => r.date === rec.date)) merged.push(rec)
    })
    return merged.sort((a,b) => a.date.localeCompare(b.date))
  }

  // Load attendance records from localStorage
  useEffect(() => {
    const savedRecords = localStorage.getItem('attendanceRecords')
    if (savedRecords) {
      const parsed = JSON.parse(savedRecords)
      const withSep = ensureSeptemberDemoRecords(parsed)
      setAttendanceRecords(withSep)
      localStorage.setItem('attendanceRecords', JSON.stringify(withSep))
    } else {
      const seeded = ensureSeptemberDemoRecords([])
      setAttendanceRecords(seeded)
      localStorage.setItem('attendanceRecords', JSON.stringify(seeded))
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Save attendance records to localStorage
  const saveAttendanceRecords = (records) => {
    localStorage.setItem('attendanceRecords', JSON.stringify(records))
    setAttendanceRecords(records)
  }

  const toggleAttendance = (studentId) => {
    setStudents(students.map(student => 
      student.id === studentId 
        ? { ...student, present: !student.present }
        : student
    ))
  }

  const markAllPresent = () => {
    setStudents(students.map(student => ({ ...student, present: true })))
  }

  const markAllAbsent = () => {
    setStudents(students.map(student => ({ ...student, present: false })))
  }

  const saveAttendance = () => {
    const attendanceData = {
      date: attendanceDate,
      students: students.map(student => ({
        id: student.id,
        name: student.name,
        rollNumber: student.rollNumber,
        present: student.present
      }))
    }

    const existingRecordIndex = attendanceRecords.findIndex(record => record.date === attendanceDate)
    let updatedRecords

    if (existingRecordIndex >= 0) {
      updatedRecords = [...attendanceRecords]
      updatedRecords[existingRecordIndex] = attendanceData
    } else {
      updatedRecords = [...attendanceRecords, attendanceData]
    }

    saveAttendanceRecords(updatedRecords)
    alert('Attendance saved successfully!')
  }

  const addStudent = () => {
    if (newStudent.name && newStudent.rollNumber) {
      const student = {
        id: students.length ? Math.max(...students.map(s => s.id)) + 1 : 1,
        name: newStudent.name,
        rollNumber: newStudent.rollNumber,
        present: false
      }
      setStudents([...students, student])
      setNewStudent({ name: '', rollNumber: '' })
      setShowAddStudent(false)
    }
  }

  const openEditStudent = (student) => {
    setEditStudent({ id: student.id, name: student.name, rollNumber: student.rollNumber })
    setShowEditStudent(true)
  }

  const saveEditStudent = () => {
    if (!editStudent.name || !editStudent.rollNumber) return
    setStudents(students.map(s => s.id === editStudent.id ? { ...s, name: editStudent.name, rollNumber: editStudent.rollNumber } : s))
    setShowEditStudent(false)
  }

  const deleteStudent = (id) => {
    if (!confirm('Delete this student?')) return
    setStudents(students.filter(s => s.id !== id))
  }

  const getAttendanceStats = () => {
    const presentCount = students.filter(student => student.present).length
    const totalCount = students.length
    const percentage = totalCount > 0 ? Math.round((presentCount / totalCount) * 100) : 0
    return { presentCount, totalCount, percentage }
  }

  const getStudentHistory = (rollNumber) => {
    return attendanceRecords
      .map(r => ({ date: r.date, present: r.students.find(s => s.rollNumber === rollNumber)?.present ?? false }))
  }

  // helper to get student details by roll
  const getStudentByRoll = (rollNumber) => students.find(s => s.rollNumber === rollNumber)

  // Monthly summary for September (excluding 5th and 7th as holidays)
  const getStudentSeptemberSummary = (rollNumber) => {
    const year = getThisYear()
    const holidays = new Set([formatDate(year,9,5), formatDate(year,9,7)])
    const monthRecords = attendanceRecords.filter(r => r.date.startsWith(`${year}-09-`) && !holidays.has(r.date))
    const daily = monthRecords
      .map(r => ({ date: r.date, label: formatHumanDate(r.date), present: r.students.find(s => s.rollNumber === rollNumber)?.present ?? false }))
    const workingDays = daily.length
    const presentDays = daily.filter(d => d.present).length
    const absentDays = workingDays - presentDays
    const percentage = workingDays > 0 ? Math.round((presentDays / workingDays) * 100) : 0
    return { workingDays, presentDays, absentDays, percentage, daily }
  }

  const handleLogin = () => {
    if (loginRole === 'teacher') {
      if (loginUserId.trim().toLowerCase() === 'rebecca' && loginPassword === 'password') {
        setCurrentUser({ role: 'teacher', id: 'rebecca' })
        return
      }
      alert('Invalid teacher credentials')
      return
    }

    // student
    const student = students.find(s => s.rollNumber.trim() === loginUserId.trim())
    if (student && loginPassword === 'password') {
      setCurrentUser({ role: 'student', id: student.rollNumber })
      return
    }
    alert('Invalid student credentials')
  }

  const handleLogout = () => {
    setCurrentUser(null)
  }

  const stats = getAttendanceStats()

  // If not logged in, show common login page
  if (!currentUser) {
    return (
      <div className="app">
        <header className="header">
          <h1>📚 Automated Attendance System</h1>
        </header>
        <div className="login-container">
          <div className="modal-content" style={{ maxWidth: 520 }}>
            <h3>Login</h3>
            <div style={{ display: 'flex', gap: 10, marginBottom: 10 }}>
              <button className={`tab ${loginRole === 'student' ? 'active' : ''}`} onClick={() => setLoginRole('student')}>Student</button>
              <button className={`tab ${loginRole === 'teacher' ? 'active' : ''}`} onClick={() => setLoginRole('teacher')}>Teacher</button>
            </div>
            <input
              type="text"
              placeholder={loginRole === 'teacher' ? 'User ID (e.g., rebecca)' : 'Roll Number (e.g., 001)'}
              value={loginUserId}
              onChange={(e) => setLoginUserId(e.target.value)}
            />
            <input
              type="password"
              placeholder="Password (password)"
              value={loginPassword}
              onChange={(e) => setLoginPassword(e.target.value)}
            />
            <div className="modal-buttons">
              <button className="btn btn-primary" onClick={handleLogin}>Login</button>
            </div>
            <div style={{ color: '#666', fontSize: 12 }}>
              Demo: Teacher ID "rebecca", password "password". Student uses roll and password "password".
            </div>
          </div>
        </div>
      </div>
    )
  }

  // Resolve student info for header (if student)
  const currentStudent = currentUser.role === 'student' ? getStudentByRoll(currentUser.id) : null

  // After login, show role-specific dashboard
  return (
    <div className="app">
      <header className="header">
        <h1>📚 Automated Attendance System</h1>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          {currentUser.role === 'teacher' ? (
            <span style={{ color: '#666', fontSize: 14 }}>Teacher: Ms. Rebecca</span>
          ) : (
            <span style={{ color: '#666', fontSize: 14 }}>Student: {currentStudent?.name || 'Unknown'} (ID {currentUser.id})</span>
          )}
          <button className="btn btn-secondary" onClick={handleLogout}>Logout</button>
        </div>
      </header>

      {currentUser.role === 'teacher' ? (
        <>
          <div className="stats-container">
            <div className="stat-card">
              <h3>Today's Attendance</h3>
              <div className="stat-number">{stats.presentCount}/{stats.totalCount}</div>
              <div className="stat-percentage">{stats.percentage}%</div>
            </div>
            <div className="stat-card">
              <h3>Total Students</h3>
              <div className="stat-number">{stats.totalCount}</div>
            </div>
            <div className="stat-card">
              <h3>Present</h3>
              <div className="stat-number present">{stats.presentCount}</div>
            </div>
            <div className="stat-card">
              <h3>Absent</h3>
              <div className="stat-number absent">{stats.totalCount - stats.presentCount}</div>
            </div>
          </div>

          {/* Read-only: controls removed */}

          <div className="students-list">
            <h2>Student List</h2>
            <div className="students-grid">
              {students.map(student => (
                <div key={student.id} className={`student-card ${student.present ? 'present' : 'absent'}`}>
                  <div className="student-info">
                    <h4>{student.name}</h4>
                    <p>Roll: {student.rollNumber}</p>
                  </div>
                  <div>
                    <span className={`badge ${student.present ? 'badge-present' : 'badge-absent'}`}>
                      {student.present ? 'Present' : 'Absent'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="attendance-history">
            <h2>Attendance History</h2>
            <div className="history-list">
              {attendanceRecords.slice(-10).reverse().map((record, index) => {
                const presentCount = record.students.filter(s => s.present).length
                const totalCount = record.students.length
                const percentage = Math.round((presentCount / totalCount) * 100)
                const isToday = record.date === attendanceDate
                
                return (
                  <div key={index} className={`history-item ${isToday ? 'today' : ''}`}>
                    <div className="history-date">
                      {record.date}
                      {isToday && <span className="today-badge">Today</span>}
                    </div>
                    <div className="history-stats">
                      <div className="stats-row">
                        <span className="present-count">Present: {presentCount}</span>
                        <span className="absent-count">Absent: {totalCount - presentCount}</span>
                      </div>
                      <div className="percentage">{percentage}%</div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </>
      ) : (
        // Student View (read-only)
        <div className="students-list">
          <h2>Student Portal</h2>

          {(() => {
            const me = currentStudent
            return (
              <div className="details-card">
                <div className="details-title">Student Details</div>
                <div className="details-row"><span>Student ID</span><strong>{me?.rollNumber || currentUser.id}</strong></div>
                <div className="details-row"><span>Student Name</span><strong>{me?.name || 'Unknown'}</strong></div>
              </div>
            )
          })()}

          <div className="stat-card" style={{ marginBottom: 10 }}>
            <h3>Roll {currentUser.id} — September Summary</h3>
          </div>

          {(() => {
            const summary = getStudentSeptemberSummary(currentUser.id)
            return (
              <div className="month-summary">
                <div className="kpi-grid">
                  <div className="kpi-card">
                    <div className="kpi-label">Working Days</div>
                    <div className="kpi-value">{summary.workingDays}</div>
                  </div>
                  <div className="kpi-card">
                    <div className="kpi-label">Present</div>
                    <div className="kpi-value present">{summary.presentDays}</div>
                  </div>
                  <div className="kpi-card">
                    <div className="kpi-label">Absent</div>
                    <div className="kpi-value absent">{summary.absentDays}</div>
                  </div>
                  <div className="kpi-card">
                    <div className="kpi-label">Percentage</div>
                    <div className="kpi-value">{summary.percentage}%</div>
                  </div>
                </div>

                <div className="progress">
                  <div className="progress-bar" style={{ width: `${summary.percentage}%` }} />
                </div>
                <div className="progress-labels">
                  <span>0%</span>
                  <span>{summary.percentage}%</span>
                  <span>100%</span>
                </div>

                <div className="legend">
                  <span className="badge badge-present">Present</span>
                  <span className="badge badge-absent">Absent</span>
                  <span className="badge badge-holiday">Holiday Excluded</span>
                </div>

                <div className="month-table">
                  <div className="month-table-head">
                    <div>Date</div>
                    <div>Status</div>
                    <div>Percent</div>
                  </div>
                  {summary.daily.map((d, idx) => (
                    <div key={idx} className="month-table-row">
                      <div>{d.label}</div>
                      <div>
                        <span className={`badge ${d.present ? 'badge-present' : 'badge-absent'}`}>
                          {d.present ? 'Present' : 'Absent'}
                        </span>
                      </div>
                      <div>{Math.round((summary.daily.slice(0, idx + 1).filter(x => x.present).length / (idx + 1)) * 100)}%</div>
                    </div>
                  ))}
                </div>

                <div className="note">Holidays excluded: 5 Sep (Eid), 7 Sep (Sunday)</div>
              </div>
            )
          })()}

          <div className="attendance-history" style={{ maxHeight: 'unset', marginTop: 12 }}>
            <h2>Your Recent Attendance</h2>
            <div className="history-list">
              {getStudentHistory(currentUser.id).slice(-20).reverse().map((r, idx) => (
                <div key={idx} className="history-item">
                  <div className="history-date">{r.date}</div>
                  <div className="history-stats">
                    <span className={r.present ? 'present-count' : 'absent-count'}>
                      {r.present ? 'Present' : 'Absent'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default App
