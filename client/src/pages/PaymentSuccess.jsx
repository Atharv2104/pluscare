import React, { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import API from '../api';
import { FaCheckCircle, FaSpinner } from 'react-icons/fa';
import toast from 'react-hot-toast';

const PaymentSuccess = () => {
  const [searchParams] = useSearchParams();
  const [status, setStatus] = useState('verifying'); // verifying, success, error
  const navigate = useNavigate();

  useEffect(() => {
    const sessionId = searchParams.get('session_id');
    const appointmentId = searchParams.get('appointmentId');

    if (!sessionId || !appointmentId) {
      setStatus('error');
      return;
    }

    const verifyPayment = async () => {
      try {
        await API.post('/payments/verify-session', { sessionId, appointmentId });
        setStatus('success');
        toast.success('Payment successful! Your appointment is confirmed.');
        setTimeout(() => navigate('/dashboard'), 3000);
      } catch (error) {
        console.error("Verification failed:", error);
        setStatus('error');
      }
    };

    verifyPayment();
  }, [searchParams, navigate]);

  return (
    <div className="min-h-[calc(100vh-64px)] bg-[#f4f7fa] flex items-center justify-center p-4">
      <div className="bg-white p-8 rounded-2xl shadow-xl max-w-md w-full text-center">
        {status === 'verifying' && (
          <div className="flex flex-col items-center">
            <FaSpinner className="animate-spin text-5xl text-blue-600 mb-4" />
            <h2 className="text-2xl font-bold text-gray-800 mb-2">Verifying Payment...</h2>
            <p className="text-gray-500">Please wait while we confirm your appointment.</p>
          </div>
        )}

        {status === 'success' && (
          <div className="flex flex-col items-center animate-fadeIn">
            <FaCheckCircle className="text-6xl text-green-500 mb-4" />
            <h2 className="text-2xl font-bold text-gray-800 mb-2">Payment Successful!</h2>
            <p className="text-gray-500 mb-6">Your appointment has been confirmed. Redirecting to Dashboard...</p>
            <button 
              onClick={() => navigate('/dashboard')}
              className="bg-blue-600 text-white px-6 py-2 rounded-full font-bold hover:bg-blue-700 transition w-full"
            >
              Go to Dashboard Now
            </button>
          </div>
        )}

        {status === 'error' && (
          <div className="flex flex-col items-center animate-fadeIn">
            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center text-red-500 text-3xl mb-4 font-bold">X</div>
            <h2 className="text-2xl font-bold text-gray-800 mb-2">Verification Failed</h2>
            <p className="text-gray-500 mb-6">We could not verify your payment. If you were charged, please contact support.</p>
            <button 
              onClick={() => navigate('/')}
              className="bg-gray-200 text-gray-700 px-6 py-2 rounded-full font-bold hover:bg-gray-300 transition w-full"
            >
              Return Home
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default PaymentSuccess;
