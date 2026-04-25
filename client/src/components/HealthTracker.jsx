import React, { useState, useEffect } from 'react';
import API from '../api';
import toast from 'react-hot-toast';
import { Line } from 'react-chartjs-2';
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend } from 'chart.js';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend);

const HealthTracker = () => {
  const [metrics, setMetrics] = useState([]);
  const [form, setForm] = useState({ date: new Date().toISOString().split('T')[0], steps: '', heartRate: '', sleepHours: '' });

  useEffect(() => {
    fetchMetrics();
    // eslint-disable-next-line
  }, []);

  const fetchMetrics = async () => {
    try {
      const { data } = await API.get('/health');
      setMetrics(data);
    } catch (err) {
      toast.error('Failed to load health metrics');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await API.post('/health', {
        date: form.date,
        steps: Number(form.steps),
        heartRate: Number(form.heartRate),
        sleepHours: Number(form.sleepHours)
      });
      toast.success('Metrics logged successfully!');
      fetchMetrics();
      setForm({ ...form, steps: '', heartRate: '', sleepHours: '' });
    } catch (err) {
      toast.error('Failed to log metrics');
    }
  };

  const chartData = {
    labels: metrics.map(m => m.date),
    datasets: [
      {
        label: 'Steps',
        data: metrics.map(m => m.steps),
        borderColor: 'rgb(53, 162, 235)',
        backgroundColor: 'rgba(53, 162, 235, 0.5)',
        yAxisID: 'y'
      },
      {
        label: 'Heart Rate (bpm)',
        data: metrics.map(m => m.heartRate),
        borderColor: 'rgb(255, 99, 132)',
        backgroundColor: 'rgba(255, 99, 132, 0.5)',
        yAxisID: 'y1'
      }
    ]
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    interaction: { mode: 'index', intersect: false },
    stacked: false,
    scales: {
      y: { type: 'linear', display: true, position: 'left' },
      y1: { type: 'linear', display: true, position: 'right', grid: { drawOnChartArea: false } }
    }
  };

  return (
    <div className="max-w-5xl animate-fadeIn space-y-8">
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-8">
        <h2 className="text-xl font-bold text-gray-900 mb-6 flex items-center">
          Log Daily Health Data
        </h2>
        <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Date</label>
            <input type="date" required className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-600 outline-none text-gray-600" value={form.date} onChange={(e) => setForm({...form, date: e.target.value})} />
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Steps</label>
            <input type="number" placeholder="e.g. 5000" required className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-600 outline-none" value={form.steps} onChange={(e) => setForm({...form, steps: e.target.value})} />
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Heart Rate (bpm)</label>
            <input type="number" placeholder="e.g. 72" required className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-600 outline-none" value={form.heartRate} onChange={(e) => setForm({...form, heartRate: e.target.value})} />
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Sleep (Hrs)</label>
            <input type="number" step="0.5" placeholder="e.g. 7.5" required className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-600 outline-none" value={form.sleepHours} onChange={(e) => setForm({...form, sleepHours: e.target.value})} />
          </div>
          <div className="md:col-span-4 mt-2">
            <button type="submit" className="bg-blue-600 text-white px-8 py-3 rounded-lg font-bold hover:bg-blue-700 transition shadow-md w-full md:w-auto">Update Data</button>
          </div>
        </form>
      </div>

      {metrics.length > 0 && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-8">
           <h2 className="text-xl font-bold text-gray-900 mb-6">Health Trends</h2>
           <div className="w-full h-80">
             <Line options={chartOptions} data={chartData} />
           </div>
        </div>
      )}
    </div>
  );
};

export default HealthTracker;
