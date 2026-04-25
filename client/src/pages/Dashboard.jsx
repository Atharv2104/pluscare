import React, { useEffect, useState } from 'react';
import API from '../api';
import { useNavigate } from 'react-router-dom';
import { 
  FaThLarge, FaCalendarAlt, FaUserMd, FaEnvelope, 
  FaUser, FaCog, FaSignOutAlt, FaCheckCircle, FaClock, FaLock, FaBell, FaPaperPlane, FaNotesMedical, FaPills, FaTrash, FaVideo, FaHeartbeat, FaFilePrescription, FaMoon, FaSun
} from 'react-icons/fa';
import HealthTracker from '../components/HealthTracker';
import Prescriptions from '../components/Prescriptions';
import toast from 'react-hot-toast';
import { io } from 'socket.io-client';
import VideoCall from '../components/VideoCall';

// Calendar & Charts Imports
import { Calendar, dateFnsLocalizer } from 'react-big-calendar';
import format from 'date-fns/format';
import parse from 'date-fns/parse';
import startOfWeek from 'date-fns/startOfWeek';
import getDay from 'date-fns/getDay';
import enUS from 'date-fns/locale/en-US';
import 'react-big-calendar/lib/css/react-big-calendar.css';
import { Chart as ChartJS, ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement, Title } from 'chart.js';
import { Pie, Bar } from 'react-chartjs-2';

ChartJS.register(ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement, Title);

const locales = { 'en-US': enUS };
const localizer = dateFnsLocalizer({ format, parse, startOfWeek, getDay, locales });

const socket = io('http://localhost:5000'); // Connect to backend socket server

const Dashboard = () => {
  const [appointments, setAppointments] = useState([]);
  const [doctorsList, setDoctorsList] = useState([]);
  const [activeTab, setActiveTab] = useState('Dashboard');
  const [viewMode, setViewMode] = useState('calendar'); // 'table' or 'calendar'
  const navigate = useNavigate();
  
  const [user, setUser] = useState(JSON.parse(localStorage.getItem('user')));
  const [darkMode, setDarkMode] = useState(localStorage.getItem('theme') === 'dark');

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [darkMode]);

  // Form States
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState({ 
    name: user?.name || '', 
    email: user?.email || '', 
    specialization: user?.specialization || '',
    bio: user?.bio || '',
    workingHours: user?.workingHours || '',
    availableDays: user?.availableDays || []
  });
  const [passwordForm, setPasswordForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });

  // Medical History State
  const [recordForm, setRecordForm] = useState({ condition: '', medication: '', date: '', notes: '' });
  const [recordFile, setRecordFile] = useState(null);
  const [selectedPatientForRecord, setSelectedPatientForRecord] = useState(null);

  // Messages State (Smart Chat)
  const [activeChat, setActiveChat] = useState(null); // Will store the appointment object or user info
  const [messageInput, setMessageInput] = useState('');
  const [messages, setMessages] = useState([]);

  // Video Call State
  const [isVideoCallActive, setIsVideoCallActive] = useState(false);
  const [isCallInitiator, setIsCallInitiator] = useState(false);
  const [incomingCall, setIncomingCall] = useState(false);

  useEffect(() => {
    if (!user) return navigate('/login');
    API.get('/doctors/my-appointments').then(({ data }) => setAppointments(Array.isArray(data) ? data : [])).catch(() => console.log("Failed to fetch appts"));
    API.get('/doctors/list').then(({ data }) => setDoctorsList(data)).catch(() => console.log("Failed to fetch doctors"));

    // Listen for incoming messages matching our active chat
    socket.on('receive_message', (data) => {
      setMessages(prev => {
        return [...prev, { id: Date.now(), senderId: data.senderId, senderName: data.senderName, text: data.text, time: data.time, chatId: data.chatId }];
      });
    });

    // Listen for incoming video calls
    socket.on('call_user', (data) => {
      // If we receive a call
      setIncomingCall(true);
      
      // Automatically set active chat to the room if we are not already in it
      // Find the appointment that matches this room
      const appt = appointments.find(a => a._id === data.room);
      if (appt) {
        setActiveChat(appt);
        setIsVideoCallActive(true);
        setIsCallInitiator(false);
      }
    });

    return () => {
      socket.off('receive_message');
      socket.off('call_user');
    };
  }, [user, navigate, appointments]);

  // When activeChat changes, fetch history and join room
  useEffect(() => {
    if (activeChat) {
      const chatId = activeChat._id; // Using appointment ID as room ID
      
      // Fetch message history
      API.get(`/messages/${chatId}`)
        .then(({ data }) => {
          setMessages(data);
        })
        .catch(err => console.error("Failed to load messages", err));

      // Join the socket room
      socket.emit('join_chat', chatId);
    }
  }, [activeChat]);


  const handleLogout = () => { localStorage.clear(); navigate('/login'); };

  const handleStatusUpdate = async (appointmentId, status) => {
    try {
      await API.post('/doctors/update-status', { appointmentId, status });
      setAppointments((prev) => prev.map((appt) => appt._id === appointmentId ? { ...appt, status } : appt));
      toast.success(`Appointment ${status}`);
    } catch (err) { toast.error('Failed to update status'); }
  };

  const handleProfileUpdate = async (e) => {
    e.preventDefault();
    try {
      const { data } = await API.put('/auth/profile', editForm);
      localStorage.setItem('user', JSON.stringify(data)); 
      setUser(data); 
      toast.success('Profile updated successfully!');
      setIsEditing(false);
    } catch (err) { toast.error('Failed to update profile'); }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (passwordForm.newPassword !== passwordForm.confirmPassword) return toast.error("New passwords do not match!");
    try {
      const { data } = await API.put('/auth/password', { currentPassword: passwordForm.currentPassword, newPassword: passwordForm.newPassword });
      toast.success(data.message);
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) { toast.error(err.response?.data?.message || 'Failed to change password'); }
  };

  // ==========================================
  // MEDICAL HISTORY FUNCTIONS
  // ==========================================
  const handleAddMedicalRecord = async (e) => {
    e.preventDefault();
    try {
      const formData = new FormData();
      formData.append('condition', recordForm.condition);
      formData.append('medication', recordForm.medication);
      formData.append('date', recordForm.date);
      formData.append('notes', recordForm.notes);
      if (recordFile) formData.append('file', recordFile);

      if (user.isDoctor && selectedPatientForRecord) {
        // Doctor adding record to patient
        formData.append('patientId', selectedPatientForRecord);
        await API.post('/doctors/patient-record', formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        toast.success('Prescription securely saved to patient file!');
        setSelectedPatientForRecord(null);
        setActiveTab('My Appointments');
      } else {
        // Patient adding their own record
        const { data } = await API.post('/auth/medical-history', formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        localStorage.setItem('user', JSON.stringify(data)); 
        setUser(data); 
        toast.success('Medical record added successfully!');
      }
      setRecordForm({ condition: '', medication: '', date: '', notes: '' }); 
      setRecordFile(null);
    } catch (err) { toast.error(err.response?.data?.message || 'Failed to add record'); }
  };

  const handleDeleteMedicalRecord = async (recordId) => {
    if(!window.confirm("Are you sure you want to delete this record?")) return;
    try {
      const { data } = await API.delete(`/auth/medical-history/${recordId}`);
      localStorage.setItem('user', JSON.stringify(data));
      setUser(data);
      toast.success('Medical record deleted');
    } catch (err) { toast.error('Failed to delete record'); }
  };

  // ==========================================
  // SMART CHAT LOGIC
  // ==========================================
  const handleSendMessage = (e) => {
    e.preventDefault();
    if (!messageInput.trim() || !activeChat) return;

    const userText = messageInput;
    const timeNow = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const chatId = activeChat._id;

    const messageData = {
      chatId: chatId,
      senderId: user._id,
      senderName: user.name,
      text: userText,
      time: timeNow
    };

    // Update locally instantly
    setMessages(prev => [...prev, messageData]);
    setMessageInput('');

    // Emit to socket server
    socket.emit('send_message', messageData);
  };

  if (!user) return null;

  // ==========================================
  // VIEW COMPONENTS 
  // ==========================================

  const parseAppointmentDateTime = (dateStr, timeStr) => {
    try {
      const [hourStart, minStartPart] = timeStr.split(':');
      const [minStart, period] = minStartPart.trim().split(' ');
      let hour = parseInt(hourStart, 10);
      if (period === 'PM' && hour !== 12) hour += 12;
      if (period === 'AM' && hour === 12) hour = 0;
      const d = new Date(dateStr);
      d.setHours(hour, parseInt(minStart, 10), 0, 0);
      return d;
    } catch {
      return new Date();
    }
  };

  const calendarEvents = appointments.map(appt => {
    const start = parseAppointmentDateTime(appt.date, appt.time);
    return {
      title: user.isDoctor ? `Patient: ${appt.userName}` : `Dr. ${appt.doctorName}`,
      start: start,
      end: new Date(start.getTime() + 30 * 60000), // 30 mins later
      resource: appt,
    };
  });

  const chartData = {
    labels: ['Pending', 'Approved', 'Cancelled'],
    datasets: [{
      data: [
        appointments.filter(a => a.status === 'pending').length,
        appointments.filter(a => a.status === 'approved').length,
        appointments.filter(a => a.status === 'cancelled').length,
      ],
      backgroundColor: ['#fef08a', '#bbf7d0', '#fecaca'],
      borderColor: ['#eab308', '#22c55e', '#ef4444'],
      borderWidth: 1,
    }],
  };

  const renderOverview = () => (
    <div className="animate-fadeIn">
      <div className="flex justify-between items-end mb-8">
        <div><h1 className="text-3xl font-bold text-gray-900">Welcome Back, {user.name.split(' ')[0]}!</h1><p className="text-gray-500 mt-1">Here is the latest update on your schedule.</p></div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <StatCard title="Total Appointments" value={appointments.length} icon={<FaCalendarAlt className="text-blue-500"/>} color="bg-blue-50" />
        <StatCard title="Pending Approvals" value={appointments.filter(a => a.status === 'pending').length} icon={<FaClock className="text-yellow-500"/>} color="bg-yellow-50" />
        {user.isDoctor ? (
          <StatCard title="Estimated Earnings" value={`$${appointments.filter(a => a.status === 'approved').length * (user.fees || 50)}`} icon={<FaCheckCircle className="text-green-500"/>} color="bg-green-50" />
        ) : (
          <StatCard title="Confirmed Visits" value={appointments.filter(a => a.status === 'approved').length} icon={<FaCheckCircle className="text-green-500"/>} color="bg-green-50" />
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8">
        <div className="lg:col-span-1 bg-white rounded-xl shadow-sm border border-gray-100 p-6 flex flex-col items-center">
          <h2 className="text-lg font-bold text-gray-900 mb-4 w-full text-left">Appointment Status</h2>
          <div className="w-full max-w-[200px] aspect-square">
            <Pie data={chartData} options={{ responsive: true, maintainAspectRatio: true }} />
          </div>
        </div>

        <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-lg font-bold text-gray-900">Recent Appointments</h2>
            <button onClick={() => setActiveTab('My Appointments')} className="text-blue-600 text-sm font-semibold hover:underline">View All</button>
          </div>
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="text-gray-400 text-sm border-b border-gray-100"><th className="pb-3">Name</th><th className="pb-3">Date & Time</th><th className="pb-3">Status</th></tr>
            </thead>
            <tbody>
              {appointments.slice(0,4).map((appt) => (
                <tr key={appt._id} className="border-b border-gray-50 hover:bg-gray-50">
                  <td className="py-4 font-bold text-gray-800">{user.isDoctor ? appt.userName : appt.doctorName}</td>
                  <td className="py-4 text-gray-600 text-sm">{appt.date} at {appt.time}</td>
                  <td className="py-4"><span className={`px-3 py-1 text-xs font-bold rounded-full uppercase ${appt.status === 'pending' ? 'bg-yellow-100 text-yellow-700' : 'bg-green-100 text-green-700'}`}>{appt.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );

  const renderMyAppointments = () => (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 animate-fadeIn">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-gray-900">All Appointments</h2>
        <div className="flex bg-gray-100 rounded-lg p-1">
          <button onClick={() => setViewMode('calendar')} className={`px-4 py-1.5 rounded-md text-sm font-bold transition ${viewMode === 'calendar' ? 'bg-white shadow text-blue-600' : 'text-gray-500 hover:text-gray-700'}`}>Calendar</button>
          <button onClick={() => setViewMode('table')} className={`px-4 py-1.5 rounded-md text-sm font-bold transition ${viewMode === 'table' ? 'bg-white shadow text-blue-600' : 'text-gray-500 hover:text-gray-700'}`}>Table</button>
        </div>
      </div>

      {viewMode === 'calendar' ? (
        <div className="h-[600px] bg-white p-4">
          <Calendar
            localizer={localizer}
            events={calendarEvents}
            startAccessor="start"
            endAccessor="end"
            style={{ height: '100%' }}
            views={['month', 'week', 'day']}
            eventPropGetter={(event) => ({
              className: `bg-blue-600 text-white rounded text-xs px-1 border-none ${event.resource.status === 'pending' ? 'bg-yellow-500' : event.resource.status === 'cancelled' ? 'bg-red-500' : ''}`
            })}
          />
        </div>
      ) : (
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="text-gray-400 text-sm border-b border-gray-100">
            <th className="pb-3 font-medium">{user.isDoctor ? 'Patient Name' : 'Doctor Name'}</th>
            <th className="pb-3 font-medium">Date & Time</th>
            <th className="pb-3 font-medium">Status</th>
            {user.isDoctor && <th className="pb-3 font-medium text-right pr-4">Actions</th>}
          </tr>
        </thead>
        <tbody>
          {appointments.map((appt) => (
            <tr key={appt._id} className="border-b border-gray-50 hover:bg-gray-50">
              <td className="py-4 font-bold text-gray-800">{user.isDoctor ? appt.userName : appt.doctorName}</td>
              <td className="py-4 text-gray-600 text-sm">{appt.date} at {appt.time}</td>
              <td className="py-4"><span className={`px-3 py-1 text-xs font-bold rounded-full uppercase ${appt.status === 'pending' ? 'bg-yellow-100 text-yellow-700' : appt.status === 'approved' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>{appt.status}</span></td>
              {user.isDoctor && (
                <td className="py-4 text-right pr-4">
                  {appt.status === 'pending' && (
                    <div className="flex space-x-2 justify-end mb-2">
                      <button onClick={() => handleStatusUpdate(appt._id, 'approved')} className="bg-green-500 text-white px-3 py-1 rounded text-xs font-bold shadow-sm">Approve</button>
                      <button onClick={() => handleStatusUpdate(appt._id, 'cancelled')} className="bg-red-500 text-white px-3 py-1 rounded text-xs font-bold shadow-sm">Cancel</button>
                    </div>
                  )}
                  {appt.status === 'approved' && (
                    <button 
                      onClick={() => {
                        setSelectedPatientForRecord(appt.userId);
                        setActiveTab('Medical History');
                      }}
                      className="bg-blue-50 text-blue-600 border border-blue-200 px-3 py-1 rounded text-xs font-bold shadow-sm hover:bg-blue-600 hover:text-white transition"
                    >
                      Write Prescription
                    </button>
                  )}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
      )}
    </div>
  );

  const renderMedicalHistory = () => (
    <div className="max-w-5xl animate-fadeIn space-y-8">
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-8">
        <h2 className="text-xl font-bold text-gray-900 mb-6 flex items-center">
          <FaNotesMedical className="mr-3 text-blue-500"/> 
          {user.isDoctor && selectedPatientForRecord ? 'Write Prescription for Patient' : 'Add Medical Record'}
        </h2>
        {user.isDoctor && selectedPatientForRecord && (
          <div className="mb-4 p-3 bg-yellow-50 border border-yellow-200 text-yellow-800 rounded-lg text-sm flex items-center justify-between">
            <span>You are writing a secure prescription. This will be added directly to the patient's record.</span>
            <button type="button" onClick={() => setSelectedPatientForRecord(null)} className="font-bold underline">Cancel</button>
          </div>
        )}
        <form onSubmit={handleAddMedicalRecord} className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Condition / Diagnosis</label>
            <input type="text" placeholder="e.g. Hypertension" required className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-600 outline-none" value={recordForm.condition} onChange={(e) => setRecordForm({...recordForm, condition: e.target.value})} />
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Medication</label>
            <input type="text" placeholder="e.g. Lisinopril 10mg" required className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-600 outline-none" value={recordForm.medication} onChange={(e) => setRecordForm({...recordForm, medication: e.target.value})} />
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Date</label>
            <input type="date" required className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-600 outline-none text-gray-600" value={recordForm.date} onChange={(e) => setRecordForm({...recordForm, date: e.target.value})} />
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Notes</label>
            <input type="text" placeholder="Take once daily after food" className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-600 outline-none" value={recordForm.notes} onChange={(e) => setRecordForm({...recordForm, notes: e.target.value})} />
          </div>
          <div className="md:col-span-2">
            <label className="block text-sm font-semibold text-gray-700 mb-1">Upload Report / Prescription (Optional)</label>
            <input type="file" onChange={(e) => setRecordFile(e.target.files[0])} className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-600 outline-none bg-white text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 transition" accept=".png, .jpg, .jpeg, .pdf" />
          </div>
          <div className="md:col-span-2 mt-2">
            <button type="submit" className="bg-blue-600 text-white px-8 py-3 rounded-lg font-bold hover:bg-blue-700 transition shadow-md w-full md:w-auto">Save Record</button>
          </div>
        </form>
      </div>

      {(!user.isDoctor) && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-8">
          <h2 className="text-xl font-bold text-gray-900 mb-6 flex items-center"><FaPills className="mr-3 text-blue-500"/> My Health History</h2>
          {(!user.medicalHistory || user.medicalHistory.length === 0) ? (
            <p className="text-gray-500 text-center py-8">No medical records found. Add your first record above.</p>
          ) : (
            <div className="space-y-4">
              {user.medicalHistory.map((record) => (
                <div key={record._id} className="border border-gray-100 rounded-lg p-5 flex flex-col md:flex-row justify-between md:items-center bg-gray-50 hover:bg-white transition shadow-sm">
                  <div>
                    <h3 className="text-lg font-bold text-gray-900">{record.condition}</h3>
                    <p className="text-blue-600 font-semibold mb-2">{record.medication}</p>
                    <p className="text-sm text-gray-600"><span className="font-bold">Date:</span> {record.date}</p>
                    {record.notes && <p className="text-sm text-gray-600 mt-1"><span className="font-bold">Notes:</span> {record.notes}</p>}
                    {record.fileUrl && (
                      <p className="mt-2"><a href={`http://localhost:5000${record.fileUrl}`} target="_blank" rel="noreferrer" className="text-blue-600 font-bold hover:underline flex items-center"><FaFilePrescription className="mr-2" /> View Attachment</a></p>
                    )}
                  </div>
                  <button onClick={() => handleDeleteMedicalRecord(record._id)} className="mt-4 md:mt-0 bg-red-50 text-red-500 p-3 rounded-lg hover:bg-red-500 hover:text-white transition flex items-center justify-center">
                    <FaTrash />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );

  const renderProfile = () => (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-8 max-w-2xl animate-fadeIn">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-gray-900">My Profile</h2>
        {!isEditing && <button onClick={() => setIsEditing(true)} className="bg-blue-50 text-blue-600 px-4 py-2 rounded-lg font-bold hover:bg-blue-100">Edit Profile</button>}
      </div>
      <div className="flex items-center space-x-6 mb-8 border-b pb-8">
        <img src={user.profilePic || "https://cdn.pixabay.com/photo/2015/10/05/22/37/blank-profile-picture-973460_1280.png"} className="w-24 h-24 bg-gray-100 rounded-full object-cover border-4 border-blue-50" alt="Profile" />
        <div><h3 className="text-2xl font-bold text-gray-900">{user.name}</h3><p className="text-blue-600 font-semibold">{user.isDoctor ? 'Doctor' : 'Patient'}</p></div>
      </div>
      {!isEditing ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div><label className="text-gray-500 text-sm">Full Name</label><p className="font-semibold text-gray-900 text-lg">{user.name}</p></div>
            <div><label className="text-gray-500 text-sm">Email Address</label><p className="font-semibold text-gray-900 text-lg">{user.email || 'No email provided'}</p></div>
            {user.isDoctor && <div><label className="text-gray-500 text-sm">Specialization</label><p className="font-semibold text-gray-900 text-lg">{user.specialization || 'Not specified'}</p></div>}
            {user.isDoctor && <div><label className="text-gray-500 text-sm">Working Hours</label><p className="font-semibold text-gray-900 text-lg">{user.workingHours || 'Not specified'}</p></div>}
          </div>
          {user.isDoctor && (
            <div>
              <label className="text-gray-500 text-sm block mb-1">Available Days</label>
              <div className="flex flex-wrap gap-2">
                {user.availableDays?.map(day => <span key={day} className="bg-blue-50 text-blue-700 px-3 py-1 rounded-full text-sm font-semibold">{day}</span>)}
              </div>
            </div>
          )}
          {user.isDoctor && <div><label className="text-gray-500 text-sm">Professional Bio</label><p className="font-medium text-gray-800 bg-gray-50 p-4 rounded-lg mt-1">{user.bio || 'No bio provided'}</p></div>}
        </div>
      ) : (
        <form onSubmit={handleProfileUpdate} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div><label className="text-xs text-gray-500">Name</label><input type="text" className="w-full p-3 border rounded-lg mt-1" value={editForm.name} onChange={(e) => setEditForm({...editForm, name: e.target.value})} required /></div>
            <div><label className="text-xs text-gray-500">Email</label><input type="email" className="w-full p-3 border rounded-lg mt-1" value={editForm.email} onChange={(e) => setEditForm({...editForm, email: e.target.value})} required /></div>
            {user.isDoctor && <div><label className="text-xs text-gray-500">Specialization</label><input type="text" className="w-full p-3 border rounded-lg mt-1" value={editForm.specialization} onChange={(e) => setEditForm({...editForm, specialization: e.target.value})} required /></div>}
            {user.isDoctor && <div><label className="text-xs text-gray-500">Working Hours</label><input type="text" placeholder="e.g. 09:00 AM - 05:00 PM" className="w-full p-3 border rounded-lg mt-1" value={editForm.workingHours} onChange={(e) => setEditForm({...editForm, workingHours: e.target.value})} /></div>}
          </div>
          
          {user.isDoctor && (
            <div>
              <label className="text-xs text-gray-500 block mb-2">Available Days</label>
              <div className="flex flex-wrap gap-2">
                {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map(day => (
                  <label key={day} className="flex items-center space-x-2 bg-gray-50 px-3 py-2 rounded border cursor-pointer hover:bg-gray-100">
                    <input type="checkbox" checked={editForm.availableDays.includes(day)} onChange={(e) => {
                      const updatedDays = e.target.checked ? [...editForm.availableDays, day] : editForm.availableDays.filter(d => d !== day);
                      setEditForm({...editForm, availableDays: updatedDays});
                    }} className="text-blue-600 focus:ring-blue-500 rounded" />
                    <span className="text-sm font-medium">{day}</span>
                  </label>
                ))}
              </div>
            </div>
          )}

          {user.isDoctor && <div><label className="text-xs text-gray-500 block">Professional Bio</label><textarea className="w-full p-3 border rounded-lg mt-1" rows="3" value={editForm.bio} onChange={(e) => setEditForm({...editForm, bio: e.target.value})} placeholder="Tell patients about your experience..." /></div>}

          <div className="flex space-x-3 pt-6 border-t mt-6">
            <button type="button" onClick={() => setIsEditing(false)} className="bg-gray-100 px-6 py-2.5 rounded-lg font-bold hover:bg-gray-200">Cancel</button>
            <button type="submit" className="bg-blue-600 text-white px-6 py-2.5 rounded-lg font-bold hover:bg-blue-700 shadow-md">Save Changes</button>
          </div>
        </form>
      )}
    </div>
  );

  const renderSettings = () => (
    <div className="max-w-4xl animate-fadeIn space-y-6">
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-8">
        <h2 className="text-xl font-bold text-gray-900 mb-6 flex items-center"><FaLock className="mr-3 text-blue-500"/> Change Password</h2>
        <form onSubmit={handlePasswordChange} className="max-w-md space-y-4">
          <input type="password" placeholder="Current Password" required className="w-full p-3 border rounded-lg outline-none focus:ring-2 focus:ring-blue-600" value={passwordForm.currentPassword} onChange={(e) => setPasswordForm({...passwordForm, currentPassword: e.target.value})} />
          <input type="password" placeholder="New Password" required className="w-full p-3 border rounded-lg outline-none focus:ring-2 focus:ring-blue-600" value={passwordForm.newPassword} onChange={(e) => setPasswordForm({...passwordForm, newPassword: e.target.value})} />
          <input type="password" placeholder="Confirm New Password" required className="w-full p-3 border rounded-lg outline-none focus:ring-2 focus:ring-blue-600" value={passwordForm.confirmPassword} onChange={(e) => setPasswordForm({...passwordForm, confirmPassword: e.target.value})} />
          <button type="submit" className="bg-blue-600 text-white px-6 py-2.5 rounded-lg font-bold hover:bg-blue-700 transition shadow-md">Update Password</button>
        </form>
      </div>
    </div>
  );

  const renderMessages = () => {
    // Determine dynamic chat list (Doctors see patients, patients see doctors)
    // Only show approved appointments
    const chatList = appointments.filter(a => a.status === 'approved');

    return (
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden flex h-[600px] animate-fadeIn">
        <div className="w-1/3 border-r border-gray-100 bg-gray-50 flex flex-col">
          <div className="p-4 border-b border-gray-200 bg-white font-bold text-gray-800">Chat List</div>
          <div className="flex-1 overflow-y-auto">
            {chatList.length === 0 ? (
              <p className="p-4 text-sm text-gray-500">No active chats. Approve an appointment first.</p>
            ) : (
              chatList.map((chat) => (
                <div 
                  key={chat._id} 
                  onClick={() => setActiveChat(chat)} 
                  className={`p-4 border-b border-gray-100 cursor-pointer hover:bg-white transition ${activeChat?._id === chat._id ? 'bg-white border-l-4 border-l-blue-600' : ''}`}
                >
                  <h4 className="font-bold text-sm text-gray-900">{user.isDoctor ? chat.userName : chat.doctorName}</h4>
                  <p className="text-xs text-gray-500 truncate">{chat.date} at {chat.time}</p>
                </div>
              ))
            )}
          </div>
        </div>
        <div className="w-2/3 flex flex-col bg-white overflow-hidden relative">
          {!activeChat ? (
            <div className="flex-1 flex items-center justify-center text-gray-400 font-medium">
              Select a chat to start messaging
            </div>
          ) : (
            <>
              <div className="p-4 border-b border-gray-100 font-bold text-gray-800 shadow-sm z-10 flex justify-between items-center bg-white">
                <span>{user.isDoctor ? activeChat.userName : activeChat.doctorName}</span>
                <button 
                  onClick={() => {
                    setIsCallInitiator(true);
                    setIsVideoCallActive(true);
                  }}
                  className="bg-green-100 text-green-700 px-3 py-1.5 rounded text-xs font-bold shadow-sm hover:bg-green-200 flex items-center"
                >
                  <FaVideo className="mr-2" /> Start Video Call
                </button>
              </div>
              <div className="flex-1 p-6 overflow-y-auto bg-gray-50 flex flex-col space-y-4">
                {messages.length === 0 ? (
                  <p className="text-center text-gray-400 text-sm mt-10">No messages yet. Say hello!</p>
                ) : (
                  messages.map((msg, index) => {
                    const isMe = msg.senderId === user._id;
                    return (
                      <div key={index} className={`max-w-[75%] p-3 rounded-lg shadow-sm ${isMe ? 'bg-blue-600 text-white self-end rounded-br-none' : 'bg-white text-gray-700 self-start border border-gray-100 rounded-bl-none'}`}>
                        <p className="text-sm">{msg.text}</p>
                        <span className={`text-[10px] mt-1 block ${isMe ? 'text-blue-200 text-right' : 'text-gray-400 text-left'}`}>{msg.time}</span>
                      </div>
                    );
                  })
                )}
              </div>
              <form onSubmit={handleSendMessage} className="p-4 bg-white border-t border-gray-100 flex items-center space-x-3">
                <input type="text" placeholder="Type your message..." className="flex-1 p-3 bg-gray-100 rounded-full outline-none text-sm focus:ring-2 focus:ring-blue-200" value={messageInput} onChange={(e) => setMessageInput(e.target.value)} />
                <button type="submit" className="w-12 h-12 bg-blue-600 rounded-full flex items-center justify-center text-white hover:bg-blue-700 transition"><FaPaperPlane /></button>
              </form>
            </>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="flex bg-[#f4f7fa] dark:bg-[#0f172a] transition-colors duration-300 min-h-[calc(100vh-64px)]">
      
      {/* SIDEBAR */}
      <div className="w-64 bg-white dark:bg-white/5 dark:backdrop-blur-2xl border-r border-gray-200 dark:border-white/10 hidden md:flex flex-col z-10 shadow-sm transition-all duration-300">
        <div className="p-6 border-b border-gray-100 dark:border-white/10 flex items-center space-x-3">
          <img src={user.profilePic || "https://cdn.pixabay.com/photo/2015/10/05/22/37/blank-profile-picture-973460_1280.png"} className="w-12 h-12 rounded-full object-cover border-2 border-blue-500 p-0.5" alt="Profile" />
          <div><h3 className="font-bold text-gray-800 dark:text-white text-sm truncate w-32">{user.name}</h3><p className="text-xs text-blue-600 dark:text-blue-400 font-semibold">{user.isDoctor ? 'Doctor' : 'Patient'}</p></div>
        </div>

        <div className="flex-1 py-4 px-4 space-y-2">
          <NavItem icon={<FaThLarge />} label="Dashboard" active={activeTab === 'Dashboard'} onClick={() => setActiveTab('Dashboard')} />
          <NavItem icon={<FaCalendarAlt />} label="Appointments" active={activeTab === 'My Appointments'} onClick={() => setActiveTab('My Appointments')} />
          
          {/* THE MEDICAL HISTORY TAB IS NOW AVAILABLE TO DOCTORS AND PATIENTS! */}
          <NavItem icon={<FaNotesMedical />} label="Medical History" active={activeTab === 'Medical History'} onClick={() => setActiveTab('Medical History')} />
          {!user.isDoctor && <NavItem icon={<FaHeartbeat />} label="Health Tracker" active={activeTab === 'Health Tracker'} onClick={() => setActiveTab('Health Tracker')} />}
          <NavItem icon={<FaFilePrescription />} label="Prescriptions" active={activeTab === 'Prescriptions'} onClick={() => setActiveTab('Prescriptions')} />

          <NavItem icon={<FaEnvelope />} label="Messages" active={activeTab === 'Messages'} onClick={() => setActiveTab('Messages')} />
          <NavItem icon={<FaUser />} label="Profile" active={activeTab === 'Profile'} onClick={() => setActiveTab('Profile')} />
          <NavItem icon={<FaCog />} label="Settings" active={activeTab === 'Settings'} onClick={() => setActiveTab('Settings')} />
        </div>

        <div className="p-4 border-t border-gray-100 dark:border-white/10">
          <button onClick={() => setDarkMode(!darkMode)} className="flex items-center space-x-3 text-gray-500 dark:text-gray-300 hover:text-blue-600 dark:hover:text-amber-400 w-full px-4 py-2 font-medium transition mb-2">
            {darkMode ? <><FaSun /> <span>Light Mode</span></> : <><FaMoon /> <span>Dark Mode</span></>}
          </button>
          <button onClick={handleLogout} className="flex items-center space-x-3 text-gray-500 dark:text-gray-400 hover:text-red-500 dark:hover:text-red-400 w-full px-4 py-2 font-medium transition">
            <FaSignOutAlt /> <span>Logout</span>
          </button>
        </div>
      </div>

      {/* DYNAMIC MAIN CONTENT */}
      <div className="flex-1 p-8 overflow-y-auto">
        {activeTab === 'Dashboard' && renderOverview()}
        {activeTab === 'My Appointments' && renderMyAppointments()}
        {activeTab === 'Medical History' && renderMedicalHistory()}
        {activeTab === 'Health Tracker' && <HealthTracker />}
        {activeTab === 'Prescriptions' && <Prescriptions user={user} />}
        {activeTab === 'Messages' && renderMessages()}
        {activeTab === 'Profile' && renderProfile()}
        {activeTab === 'Settings' && renderSettings()}

        {/* EXTERNAL MODALS/OVERLAYS */}
        {isVideoCallActive && activeChat && (
          <VideoCall 
             socket={socket} 
             chatId={activeChat._id} 
             isInitiator={isCallInitiator}
             onEndCall={() => {
                setIsVideoCallActive(false);
                setIncomingCall(false);
             }}
          />
        )}
      </div>

    </div>
  );
};

const NavItem = ({ icon, label, active, onClick }) => (
  <button onClick={onClick} className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl font-medium transition ${active ? 'bg-blue-600 text-white shadow-md' : 'text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-white/10 hover:text-blue-600 dark:hover:text-blue-400'}`}>
    <span className="text-lg">{icon}</span><span>{label}</span>
  </button>
);

const StatCard = ({ title, value, icon, color }) => (
  <div className="bg-white dark:bg-white/5 dark:backdrop-blur-xl p-6 rounded-xl shadow-sm border border-gray-100 dark:border-white/10 flex items-center justify-between transition-all duration-300 hover:shadow-md">
    <div><p className="text-gray-500 dark:text-gray-400 text-sm font-semibold mb-1">{title}</p><h3 className="text-3xl font-bold text-gray-900 dark:text-white">{value}</h3></div>
    <div className={`w-14 h-14 rounded-full flex items-center justify-center text-2xl ${color}`}>{icon}</div>
  </div>
);

export default Dashboard;