import React, { useEffect, useState } from 'react';
import API from '../api';
import { useNavigate } from 'react-router-dom';
import { FaSearch, FaStar, FaMapMarkerAlt, FaTimes } from 'react-icons/fa';
import toast from 'react-hot-toast';
import ReviewSection from '../components/ReviewSection';

import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

// Fix for default marker icons in React Leaflet
delete L.Icon.Default.prototype._getIconUrl;

L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

const Home = () => {
  const [doctors, setDoctors] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState('All');
  const [viewMode, setViewMode] = useState('grid'); // 'grid' | 'map'

  // State to control the booking modal
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');

  const navigate = useNavigate();

  // Fetch doctors on load
  useEffect(() => {
    API.get('/doctors/list')
      .then(({ data }) => setDoctors(data))
      .catch(() => console.log("Failed to fetch doctors"));
  }, []);

  // Filter logic for search bar and tabs
  const filteredDoctors = doctors.filter((doc) => {
    // Only show verified doctors to patients
    if (!doc.isVerified) return false;

    const matchesSearch =
      doc.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (doc.specialization && doc.specialization.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesTab = activeTab === 'All' || (doc.specialization && doc.specialization.toLowerCase() === activeTab.toLowerCase());
    return matchesSearch && matchesTab;
  });

  // Handle the actual booking submission
  const handleBook = async (e) => {
    e.preventDefault();
    const token = localStorage.getItem('token');

    if (!token) {
      alert("Please login as a patient to book an appointment.");
      navigate('/login');
      return;
    }

    try {
      // Phase 2: Redirect to Stripe Checkout
      const { data } = await API.post('/payments/create-checkout-session', {
        doctorId: selectedDoctor._id,
        date,
        time
      });

      if (data.url) {
        window.location.href = data.url; // Redirect to Stripe
      } else {
        toast.error('Failed to initiate payment session.');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Booking Failed. Please try again.');
    }
  };

  return (
    <div className="bg-[#f4f7fa] min-h-[calc(100vh-64px)] pb-16 relative">

      {/* 1. HERO & SEARCH SECTION */}
      <div className="bg-white border-b border-gray-100 pb-12 pt-16 px-8 text-center">
        <h1 className="text-4xl font-bold text-gray-900 mb-6">Find & Book Appointments</h1>

        <div className="max-w-2xl mx-auto bg-white p-2 rounded-full shadow-md border border-gray-200 flex items-center">
          <FaSearch className="text-gray-400 ml-4" />
          <input
            type="text"
            placeholder="Search by name or specialty..."
            className="w-full p-3 outline-none ml-2 text-sm"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          <button className="bg-blue-600 text-white px-8 py-3 rounded-full font-bold hover:bg-blue-700 transition">
            Search
          </button>
        </div>
      </div>

      {/* 2. CATEGORY TABS & VIEW TOGGLE */}
      <div className="max-w-6xl mx-auto px-8 mt-12 flex flex-col md:flex-row justify-between items-center mb-12 space-y-4 md:space-y-0">
        <div className="flex justify-center space-x-4">
          {['All', 'Cardiologist', 'Dermatologist', 'Neurologist'].map(category => (
            <button
              key={category}
              onClick={() => setActiveTab(category)}
              className={`px-6 py-2 rounded-full font-semibold border transition ${activeTab === category
                  ? 'bg-blue-600 text-white border-blue-600 shadow-md'
                  : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
                }`}
            >
              {category}
            </button>
          ))}
        </div>

        {/* VIEW TOGGLE */}
        <div className="flex bg-white rounded-lg p-1 border border-gray-200 shadow-sm">
          <button
            onClick={() => setViewMode('grid')}
            className={`px-4 py-2 text-sm font-bold rounded-md transition ${viewMode === 'grid' ? 'bg-blue-50 text-blue-600 shadow-sm' : 'text-gray-500 hover:bg-gray-50'}`}
          >
            Grid
          </button>
          <button
            onClick={() => setViewMode('map')}
            className={`px-4 py-2 text-sm font-bold rounded-md transition flex items-center ${viewMode === 'map' ? 'bg-blue-50 text-blue-600 shadow-sm' : 'text-gray-500 hover:bg-gray-50'}`}
          >
            <FaMapMarkerAlt className="mr-2" /> Map Area
          </button>
        </div>
      </div>

      {/* 3. DOCTOR CARDS OR MAP VIEW */}
      <div className="max-w-6xl mx-auto px-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-6">Top Specialists near you</h2>

        {filteredDoctors.length === 0 ? (
          <p className="text-gray-500">No doctors found.</p>
        ) : viewMode === 'grid' ? (
          /* GRID VIEW */
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {filteredDoctors.map((doc) => (
              <div key={doc._id} className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden flex flex-col hover:shadow-lg transition duration-300">

                <div className="h-48 bg-gray-200 w-full flex items-center justify-center overflow-hidden">
                  <img
                    src={doc.profilePic || "https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?auto=format&fit=crop&q=80&w=400"}
                    alt="Doctor"
                    className="w-full h-full object-cover"
                  />
                </div>

                <div className="p-5 flex-1 flex flex-col">
                  <h3 className="text-lg font-bold text-gray-900">Dr. {doc.name}</h3>
                  <p className="text-sm text-gray-500 mb-3 capitalize">{doc.specialization || 'Specialist'}</p>

                  <div className="flex items-center space-x-2 mb-3">
                    <span className="font-bold text-blue-600">4.8</span>
                    <div className="flex text-yellow-400 text-xs"><FaStar /><FaStar /><FaStar /><FaStar /><FaStar /></div>
                    <span className="text-xs text-gray-400">(120 reviews)</span>
                  </div>

                  <div className="flex items-center text-gray-500 text-sm mb-6">
                    <FaMapMarkerAlt className="mr-2 text-blue-500" /> {doc.location || 'New York, NY'}
                  </div>

                  {/* THIS IS THE BUTTON THAT OPENS THE MODAL */}
                  <button
                    onClick={() => setSelectedDoctor(doc)}
                    className="mt-auto w-full bg-blue-50 text-blue-600 font-bold py-2.5 rounded-lg hover:bg-blue-600 hover:text-white transition">
                    Book Appointment
                  </button>
                </div>

              </div>
            ))}
          </div>
        ) : (
          /* MAP VIEW */
          <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 h-[600px] z-0 overflow-hidden">
            <div style={{ height: "550px", width: "100%" }}>
              <MapContainer
                center={[40.7128, -74.0060]}
                zoom={12}
                style={{ height: "100%", width: "100%", zIndex: 0 }}
              >
                <TileLayer
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />

                {filteredDoctors.map(doc => (
                  doc.coordinates && (
                    <Marker
                      key={doc._id}
                      position={[doc.coordinates.lat, doc.coordinates.lng]}
                    >
                      <Popup>
                        <div className="text-center w-40">
                          <img src={doc.profilePic} className="w-16 h-16 rounded-full mx-auto mb-2 object-cover" />
                          <h3 className="font-bold text-gray-900">Dr. {doc.name}</h3>
                          <p className="text-xs text-gray-500 mb-2">{doc.specialization}</p>
                          <button
                            onClick={() => setSelectedDoctor(doc)}
                            className="bg-blue-600 text-white text-xs px-4 py-1.5 rounded-full font-bold w-full"
                          >
                            Book Now
                          </button>
                        </div>
                      </Popup>
                    </Marker>
                  )
                ))}
              </MapContainer>
            </div>
          </div>
        )}
      </div>

      {/* ========================================= */}
      {/* 4. THE BOOKING MODAL (Pop-up Window)        */}
      {/* ========================================= */}
      {selectedDoctor && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50 p-4 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl overflow-hidden my-8">

            {/* Modal Header */}
            <div className="bg-blue-600 p-6 flex justify-between items-center text-white sticky top-0 z-10">
              <div>
                <h3 className="text-xl font-bold">Dr. {selectedDoctor.name}</h3>
                <p className="text-blue-100 text-sm">{selectedDoctor.specialization}</p>
              </div>
              <button onClick={() => setSelectedDoctor(null)} className="text-blue-100 hover:text-white transition">
                <FaTimes size={24} />
              </button>
            </div>

            <div className="flex flex-col md:flex-row">
              {/* Left Side: Booking Form */}
              <div className="md:w-1/3 p-6 border-b md:border-b-0 md:border-r border-gray-100 bg-gray-50 flex flex-col">
                <div className="mb-6 bg-white p-4 rounded border border-gray-100 shadow-sm">
                  <h4 className="font-bold text-gray-800 text-sm mb-1">About Dr. {selectedDoctor.name.split(' ')[0]}</h4>
                  <p className="text-gray-600 text-xs mb-3 italic">{selectedDoctor.bio || 'Passionate about providing the best healthcare.'}</p>

                  <h4 className="font-bold text-gray-800 text-sm mb-1">Availability</h4>
                  <p className="text-gray-600 text-xs mb-1"><span className="font-semibold text-gray-700">Days:</span> {selectedDoctor.availableDays?.join(', ') || 'Mon-Fri'}</p>
                  <p className="text-gray-600 text-xs"><span className="font-semibold text-gray-700">Hours:</span> {selectedDoctor.workingHours || '09:00 AM - 05:00 PM'}</p>
                </div>

                <h4 className="font-bold text-lg mb-4 text-gray-800">Book Appointment</h4>
                <form onSubmit={handleBook} className="flex-1 flex flex-col">
                  <div className="mb-5">
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Select Date</label>
                    <input
                      type="date"
                      required
                      className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-600 outline-none transition"
                      onChange={(e) => setDate(e.target.value)}
                    />
                  </div>

                  <div className="mb-8">
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Select Time Slot</label>
                    <select
                      className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-600 outline-none transition bg-white"
                      onChange={(e) => setTime(e.target.value)}
                      required
                    >
                      <option value="">-- Choose a time --</option>
                      <option value="09:00 AM">09:00 AM</option>
                      <option value="10:00 AM">10:00 AM</option>
                      <option value="11:30 AM">11:30 AM</option>
                      <option value="02:00 PM">02:00 PM</option>
                      <option value="04:00 PM">04:00 PM</option>
                    </select>
                  </div>

                  <div className="flex space-x-3 mt-auto pt-6">
                    <button type="button" onClick={() => setSelectedDoctor(null)} className="flex-1 bg-gray-200 text-gray-700 font-bold py-3 rounded-lg hover:bg-gray-300 transition">
                      Cancel
                    </button>
                    <button type="submit" className="flex-1 bg-blue-600 text-white font-bold py-3 rounded-lg hover:bg-blue-700 transition shadow-lg shadow-blue-200">
                      Confirm
                    </button>
                  </div>
                </form>
              </div>

              {/* Right Side: Reviews */}
              <div className="md:w-2/3 max-h-[60vh] overflow-y-auto bg-white">
                <ReviewSection doctorId={selectedDoctor._id} />
              </div>
            </div>

          </div>
        </div>
      )}

    </div>
  );
};

export default Home;