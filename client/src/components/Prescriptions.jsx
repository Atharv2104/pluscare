import React, { useState, useEffect } from 'react';
import API from '../api';
import toast from 'react-hot-toast';
import QRCode from 'react-qr-code';

const Prescriptions = ({ user }) => {
  const [prescriptions, setPrescriptions] = useState([]);
  const [isWriting, setIsWriting] = useState(false);
  const [patients, setPatients] = useState([]);
  const [selectedPrescription, setSelectedPrescription] = useState(null);
  
  // Form for doctor
  const [form, setForm] = useState({ patientId: '', condition: '', notes: '', date: new Date().toISOString().split('T')[0] });
  const [medications, setMedications] = useState([{ name: '', dosage: '', frequency: '' }]);

  useEffect(() => {
    fetchPrescriptions();
    if (user.isDoctor) fetchPatients();
    // eslint-disable-next-line
  }, [user]);

  const fetchPrescriptions = async () => {
    try {
      const { data } = await API.get('/prescriptions/my-prescriptions');
      setPrescriptions(data);
    } catch (err) {
      toast.error('Failed to load prescriptions');
    }
  };

  const fetchPatients = async () => {
     try {
       const { data } = await API.get('/doctors/my-appointments');
       const uniquePatients = [];
       const map = new Map();
       for(const item of data) {
          if (item.status === 'approved' && !map.has(item.userId)) {
             map.set(item.userId, true);
             uniquePatients.push({ _id: item.userId, name: item.userName });
          }
       }
       setPatients(uniquePatients);
     } catch (err) {
       console.error("Failed to load patients for prescriptions");
     }
  };

  const handleAddMedication = () => {
    setMedications([...medications, { name: '', dosage: '', frequency: '' }]);
  };

  const handleMedicationChange = (index, field, value) => {
    const updated = [...medications];
    updated[index][field] = value;
    setMedications(updated);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.patientId) return toast.error('Select a patient');
    try {
      await API.post('/prescriptions', { ...form, medications });
      toast.success('Prescription generated!');
      setIsWriting(false);
      fetchPrescriptions();
      setForm({ patientId: '', condition: '', notes: '', date: new Date().toISOString().split('T')[0] });
      setMedications([{ name: '', dosage: '', frequency: '' }]);
    } catch (err) {
      toast.error('Failed to write prescription');
    }
  };

  return (
    <div className="max-w-5xl animate-fadeIn space-y-6">
       <div className="flex justify-between items-center bg-white p-6 rounded-xl border border-gray-100 shadow-sm">
          <h2 className="text-xl font-bold text-gray-900">Digital Prescriptions</h2>
          {user.isDoctor && !isWriting && (
             <button onClick={() => setIsWriting(true)} className="bg-blue-600 text-white px-4 py-2 rounded-lg font-bold hover:bg-blue-700">Write Prescription</button>
          )}
          {isWriting && (
             <button onClick={() => setIsWriting(false)} className="bg-gray-200 text-gray-800 px-4 py-2 rounded-lg font-bold hover:bg-gray-300">Cancel</button>
          )}
       </div>

       {isWriting && user.isDoctor && (
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-8">
             <form onSubmit={handleSubmit} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                   <div>
                     <label className="block text-sm font-semibold text-gray-700 mb-1">Patient</label>
                     <select required className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-600 outline-none bg-white font-medium" value={form.patientId} onChange={(e) => setForm({...form, patientId: e.target.value})}>
                       <option value="">Select a patient...</option>
                       {patients.map(p => <option key={p._id} value={p._id}>{p.name}</option>)}
                     </select>
                   </div>
                   <div>
                     <label className="block text-sm font-semibold text-gray-700 mb-1">Date</label>
                     <input type="date" required className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-600 outline-none text-gray-600" value={form.date} onChange={(e) => setForm({...form, date: e.target.value})} />
                   </div>
                   <div className="md:col-span-2">
                     <label className="block text-sm font-semibold text-gray-700 mb-1">Condition / Diagnosis</label>
                     <input type="text" placeholder="e.g. Viral Infection" required className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-600 outline-none" value={form.condition} onChange={(e) => setForm({...form, condition: e.target.value})} />
                   </div>
                </div>

                <div className="border border-gray-200 rounded-lg p-5 bg-gray-50">
                  <div className="flex justify-between items-center mb-4">
                    <h3 className="font-bold text-gray-800">Medications</h3>
                    <button type="button" onClick={handleAddMedication} className="text-sm bg-blue-100 text-blue-700 px-3 py-1.5 rounded font-bold hover:bg-blue-200">+ Add Medication</button>
                  </div>
                  {medications.map((med, index) => (
                    <div key={index} className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-3">
                       <input type="text" placeholder="Name (e.g. Amoxicillin)" required className="w-full p-2.5 border rounded-lg outline-none" value={med.name} onChange={(e) => handleMedicationChange(index, 'name', e.target.value)} />
                       <input type="text" placeholder="Dosage (e.g. 500mg)" required className="w-full p-2.5 border rounded-lg outline-none" value={med.dosage} onChange={(e) => handleMedicationChange(index, 'dosage', e.target.value)} />
                       <input type="text" placeholder="Frequency (e.g. Twice a day)" required className="w-full p-2.5 border rounded-lg outline-none" value={med.frequency} onChange={(e) => handleMedicationChange(index, 'frequency', e.target.value)} />
                    </div>
                  ))}
                </div>

                <div>
                   <label className="block text-sm font-semibold text-gray-700 mb-1">Additional Notes</label>
                   <textarea rows="3" placeholder="Take after meals..." className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-600 outline-none" value={form.notes} onChange={(e) => setForm({...form, notes: e.target.value})}></textarea>
                </div>

                <button type="submit" className="bg-blue-600 text-white px-8 py-3 rounded-lg font-bold hover:bg-blue-700 shadow-md w-full md:w-auto">Generate Prescription</button>
             </form>
          </div>
       )}

       {!isWriting && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
             {prescriptions.map((px) => (
                <div key={px._id} className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 flex flex-col justify-between hover:shadow-md transition cursor-pointer" onClick={() => setSelectedPrescription(px)}>
                   <div>
                     <div className="flex justify-between items-start mb-3">
                       <h3 className="font-bold text-gray-900 truncate pr-2" title={px.condition}>{px.condition}</h3>
                       <span className="bg-blue-50 text-blue-700 text-[10px] uppercase font-bold px-2 py-1 rounded">{px.date}</span>
                     </div>
                     <p className="text-sm text-gray-500 mb-4">{user.isDoctor ? `Patient: ${px.patientName}` : `Dr. ${px.doctorName}`}</p>
                     
                     <div className="space-y-1 mb-4">
                       {px.medications.slice(0, 2).map((m, i) => (
                         <p key={i} className="text-sm font-medium text-gray-800">• {m.name} - {m.dosage}</p>
                       ))}
                       {px.medications.length > 2 && <p className="text-xs text-gray-400 italic">+{px.medications.length - 2} more medications</p>}
                     </div>
                   </div>
                   
                   <div className="mt-4 pt-4 border-t border-gray-100 flex items-center justify-between">
                      <span className="text-sm text-blue-600 font-bold">View Details</span>
                      <div className="w-8 h-8 rounded border p-1 opacity-70">
                        <QRCode value={px._id} size={24} style={{ height: "auto", maxWidth: "100%", width: "100%" }}/>
                      </div>
                   </div>
                </div>
             ))}
             {prescriptions.length === 0 && (
                <div className="col-span-full py-12 text-center text-gray-500 bg-white border rounded-xl">
                   No prescriptions found.
                </div>
             )}
          </div>
       )}

       {selectedPrescription && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 animate-fadeIn">
            <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto hidden-scrollbar">
              <div className="bg-blue-600 p-6 text-white sticky top-0 flex justify-between items-start rounded-t-2xl z-10 w-full shadow-md">
                 <div>
                    <h2 className="text-2xl font-bold">Digital Prescription</h2>
                    <p className="text-blue-100 mt-1">ID: {selectedPrescription._id.substring(0, 8).toUpperCase()}</p>
                 </div>
                 <button onClick={() => setSelectedPrescription(null)} className="text-3xl hover:text-red-200 transition">&times;</button>
              </div>

              <div className="p-8">
                 <div className="flex flex-col md:flex-row gap-8 mb-8">
                   <div className="flex-1 space-y-4">
                     <div>
                       <p className="text-sm text-gray-500 uppercase font-bold tracking-wider mb-1">Doctor Info</p>
                       <p className="font-bold text-gray-900 text-lg">Dr. {selectedPrescription.doctorName}</p>
                     </div>
                     <div>
                       <p className="text-sm text-gray-500 uppercase font-bold tracking-wider mb-1">Patient Info</p>
                       <p className="font-bold text-gray-900 text-lg">{selectedPrescription.patientName}</p>
                     </div>
                     <div>
                       <p className="text-sm text-gray-500 uppercase font-bold tracking-wider mb-1">Diagnosis / Condition</p>
                       <p className="font-medium text-gray-800">{selectedPrescription.condition}</p>
                     </div>
                   </div>
                   
                   <div className="w-full md:w-48 flex flex-col items-center justify-center bg-gray-50 p-4 border border-blue-100 rounded-xl">
                     <p className="text-xs font-bold text-center text-blue-600 uppercase mb-3">Scan at Pharmacy</p>
                     <div className="bg-white p-2 border shadow-sm rounded-lg">
                       <QRCode value={selectedPrescription._id} size={130} />
                     </div>
                   </div>
                 </div>

                 <div className="mb-6 border-t pt-6">
                    <p className="text-sm text-gray-500 uppercase font-bold tracking-wider mb-4">Medications</p>
                    <div className="space-y-3">
                       {selectedPrescription.medications.map((m, i) => (
                         <div key={i} className="flex justify-between items-center bg-gray-50 p-4 rounded-lg border border-gray-100">
                           <div>
                             <p className="font-bold text-gray-900 text-lg">{m.name}</p>
                             <p className="text-sm text-blue-600 font-semibold">{m.dosage}</p>
                           </div>
                           <span className="bg-white border text-gray-700 px-4 py-2 rounded-full text-sm font-semibold shadow-sm">{m.frequency}</span>
                         </div>
                       ))}
                    </div>
                 </div>

                 {selectedPrescription.notes && (
                   <div className="bg-yellow-50 border border-yellow-200 p-4 rounded-lg">
                      <p className="text-xs text-yellow-800 uppercase font-bold tracking-wider mb-1">Doctor's Notes</p>
                      <p className="text-sm font-medium text-yellow-900">{selectedPrescription.notes}</p>
                   </div>
                 )}
              </div>
            </div>
          </div>
       )}
    </div>
  );
};

export default Prescriptions;
