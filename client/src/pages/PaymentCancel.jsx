import React, { useEffect } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import API from '../api';
import { FaTimesCircle } from 'react-icons/fa';

const PaymentCancel = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  useEffect(() => {
    const appointmentId = searchParams.get('appointmentId');
    if (appointmentId) {
      // Background cleanup: Delete the placeholder appointment when payment is cancelled
      API.post(`/payments/cancel-appointment/${appointmentId}`)
        .catch(err => console.error("Could not cleanup cancelled appointment", err));
    }
  }, [searchParams]);

  return (
    <div className="min-h-[calc(100vh-64px)] bg-[#f4f7fa] flex items-center justify-center p-4">
      <div className="bg-white p-8 rounded-2xl shadow-xl max-w-md w-full text-center animate-fadeIn">
        <FaTimesCircle className="text-6xl text-red-500 mb-4 mx-auto" />
        <h2 className="text-2xl font-bold text-gray-800 mb-2">Payment Cancelled</h2>
        <p className="text-gray-500 mb-6">
          Your booking process was interrupted and no charges were made.
        </p>
        <div className="flex flex-col space-y-3">
          <button 
            onClick={() => navigate('/')}
            className="bg-blue-600 text-white px-6 py-3 rounded-xl font-bold hover:bg-blue-700 transition w-full shadow-lg"
          >
            Try Booking Again
          </button>
          <Link 
            to="/dashboard"
            className="text-gray-500 font-semibold hover:text-gray-800 transition"
          >
            Return to Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
};

export default PaymentCancel;
