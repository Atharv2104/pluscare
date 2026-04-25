import React, { useEffect, useState } from 'react';
import API from '../api';
import { useNavigate } from 'react-router-dom';
import { FaUserShield, FaUsers, FaUserMd, FaCalendarAlt, FaDollarSign, FaCheckCircle, FaTimesCircle, FaSignOutAlt } from 'react-icons/fa';
import toast from 'react-hot-toast';

const AdminDashboard = () => {
  const [stats, setStats] = useState({ totalUsers: 0, totalDoctors: 0, totalAppointments: 0, totalRevenue: 0 });
  const [doctors, setDoctors] = useState([]);
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem('user'));

  useEffect(() => {
    // Basic protection (better protection handled by backend)
    if (!user || !user.isAdmin) {
      navigate('/login');
      return;
    }

    fetchData();
  }, [user, navigate]);

  const fetchData = async () => {
    try {
      const statsRes = await API.get('/admin/stats');
      setStats(statsRes.data);
      
      const docsRes = await API.get('/admin/doctors');
      setDoctors(docsRes.data);
    } catch (err) {
      toast.error('Failed to load admin data');
    }
  };

  const handleToggleVerification = async (doctorId) => {
    try {
      const { data } = await API.put(`/admin/verify-doctor/${doctorId}`);
      setDoctors(doctors.map(doc => doc._id === doctorId ? { ...doc, isVerified: data.isVerified } : doc));
      toast.success(data.message);
    } catch (err) {
      toast.error('Failed to update status');
    }
  };

  const handleLogout = () => {
    localStorage.clear();
    navigate('/login');
  };

  if (!user || !user.isAdmin) return null;

  return (
    <div className="flex bg-[#f4f7fa] min-h-[calc(100vh-64px)]">
      {/* SIDEBAR */}
      <div className="w-64 bg-gray-900 text-white flex flex-col hidden md:flex">
        <div className="p-6 border-b border-gray-800 flex items-center space-x-3">
          <FaUserShield className="text-blue-500 text-3xl" />
          <div>
            <h3 className="font-bold text-lg">Admin Panel</h3>
            <p className="text-xs text-gray-400">System Management</p>
          </div>
        </div>
        <div className="flex-1 py-4">
          <button className="w-full text-left px-6 py-3 bg-gray-800 text-blue-400 border-l-4 border-blue-500 font-bold">
            Overview
          </button>
        </div>
        <div className="p-4 border-t border-gray-800">
          <button onClick={handleLogout} className="flex items-center space-x-3 text-gray-400 hover:text-red-400 w-full px-4 py-2 font-medium transition">
            <FaSignOutAlt /> <span>Logout</span>
          </button>
        </div>
      </div>

      {/* MAIN CONTENT */}
      <div className="flex-1 p-8 overflow-y-auto">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">Platform Overview</h1>

        {/* STATS CARDS */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <StatCard title="Total Patients" value={stats.totalUsers} icon={<FaUsers />} color="bg-blue-100 text-blue-600" />
          <StatCard title="Total Doctors" value={stats.totalDoctors} icon={<FaUserMd />} color="bg-green-100 text-green-600" />
          <StatCard title="Appointments" value={stats.totalAppointments} icon={<FaCalendarAlt />} color="bg-purple-100 text-purple-600" />
          <StatCard title="Platform Revenue" value={`$${stats.totalRevenue}`} icon={<FaDollarSign />} color="bg-yellow-100 text-yellow-600" />
        </div>

        {/* DOCTORS TABLE */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 overflow-hidden">
          <h2 className="text-xl font-bold text-gray-900 mb-6">Doctor Verification Management</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50 text-gray-500 text-sm uppercase tracking-wider">
                  <th className="p-4 rounded-tl-lg">Doctor Name</th>
                  <th className="p-4">Specialization</th>
                  <th className="p-4">Email</th>
                  <th className="p-4">Status</th>
                  <th className="p-4 text-right rounded-tr-lg">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {doctors.map(doc => (
                  <tr key={doc._id} className="hover:bg-gray-50 transition">
                    <td className="p-4 flex items-center space-x-3">
                      <img src={doc.profilePic} alt="Profile" className="w-10 h-10 rounded-full object-cover border border-gray-200" />
                      <span className="font-bold text-gray-800">Dr. {doc.name}</span>
                    </td>
                    <td className="p-4 text-gray-600">{doc.specialization}</td>
                    <td className="p-4 text-gray-600 text-sm">{doc.email}</td>
                    <td className="p-4">
                      <span className={`px-3 py-1 text-xs font-bold rounded-full flex items-center w-max ${doc.isVerified ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                        {doc.isVerified ? <FaCheckCircle className="mr-1"/> : <FaTimesCircle className="mr-1"/>}
                        {doc.isVerified ? 'Verified' : 'Unverified'}
                      </span>
                    </td>
                    <td className="p-4 text-right">
                      <button 
                        onClick={() => handleToggleVerification(doc._id)}
                        className={`px-4 py-2 rounded-lg text-sm font-bold shadow-sm transition ${doc.isVerified ? 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50' : 'bg-blue-600 text-white hover:bg-blue-700'}`}
                      >
                        {doc.isVerified ? 'Revoke Access' : 'Verify Doctor'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

const StatCard = ({ title, value, icon, color }) => (
  <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 flex items-center justify-between">
    <div>
      <p className="text-gray-500 text-sm font-semibold mb-1 uppercase tracking-wider">{title}</p>
      <h3 className="text-3xl font-bold text-gray-900">{value}</h3>
    </div>
    <div className={`w-14 h-14 rounded-xl flex items-center justify-center text-2xl ${color}`}>
      {icon}
    </div>
  </div>
);

export default AdminDashboard;
