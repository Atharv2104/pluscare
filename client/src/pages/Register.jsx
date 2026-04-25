import React, { useState } from 'react';
import API from '../api';
import { useNavigate, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import toast from 'react-hot-toast';

const Register = () => {
  const [isDoctorTab, setIsDoctorTab] = useState(false);
  const navigate = useNavigate();

  // Dynamic Validation Schema based on role
  const schema = yup.object().shape({
    name: yup.string().required('Full Name is required'),
    email: yup.string().email('Invalid email format').required('Email is required'),
    password: yup.string().min(6, 'Password must be at least 6 characters').required('Password is required'),
    specialization: isDoctorTab ? yup.string().required('Specialization is required for doctors') : yup.string().notRequired(),
  });

  const { register, handleSubmit, formState: { errors }, reset } = useForm({
    resolver: yupResolver(schema),
    mode: 'onTouched',
  });

  const onSubmit = async (data) => {
    try {
      // Send data to backend
      const response = await API.post('/auth/register', { 
        name: data.name,
        email: data.email,
        password: data.password,
        isDoctor: isDoctorTab,
        specialization: isDoctorTab ? data.specialization : ''
      });
      
      toast.success(response.data.message || 'Registration Successful! Please Login.');
      reset();
      navigate('/login');
      
    } catch (err) { 
      const errorMessage = err.response?.data?.message || 'Network error or server is down.';
      toast.error(`Registration Failed: ${errorMessage}`); 
    }
  };

  return (
    <div className="min-h-[calc(100vh-64px)] bg-gray-50 flex flex-col justify-center py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl w-full mx-auto bg-white rounded-2xl shadow-xl overflow-hidden flex flex-col md:flex-row">
        
        {/* Left Side: Form */}
        <div className="w-full md:w-1/2 p-8 md:p-12 lg:p-16 flex flex-col justify-center">
          <h2 className="text-3xl font-bold text-gray-900 mb-2">Register to PulseCare</h2>
          <p className="text-gray-500 mb-8">Create your account to book or manage appointments.</p>
          
          {/* Tabs */}
          <div className="flex bg-gray-100 p-1 rounded-lg mb-8">
            <button 
              type="button" 
              onClick={() => { setIsDoctorTab(false); reset(); }} 
              className={`flex-1 py-2 rounded-md font-semibold text-sm transition ${!isDoctorTab ? 'bg-white shadow text-blue-600' : 'text-gray-500 hover:text-gray-700'}`}
            >
              🧍‍♂️ I am a Patient
            </button>
            <button 
              type="button" 
              onClick={() => { setIsDoctorTab(true); reset(); }} 
              className={`flex-1 py-2 rounded-md font-semibold text-sm transition ${isDoctorTab ? 'bg-white shadow text-blue-600' : 'text-gray-500 hover:text-gray-700'}`}
            >
              👨‍⚕️ I am a Doctor
            </button>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
              <input 
                className={`w-full px-4 py-3 bg-gray-50 border rounded-lg focus:ring-2 outline-none transition text-sm ${errors.name ? 'border-red-500 focus:ring-red-600' : 'border-gray-200 focus:ring-blue-600'}`} 
                placeholder="John Doe" 
                {...register('name')}
              />
              {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name.message}</p>}
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Email Address</label>
              <input 
                className={`w-full px-4 py-3 bg-gray-50 border rounded-lg focus:ring-2 outline-none transition text-sm ${errors.email ? 'border-red-500 focus:ring-red-600' : 'border-gray-200 focus:ring-blue-600'}`} 
                type="email" 
                placeholder="you@example.com" 
                {...register('email')}
              />
              {errors.email && <p className="text-red-500 text-xs mt-1">{errors.email.message}</p>}
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
              <input 
                className={`w-full px-4 py-3 bg-gray-50 border rounded-lg focus:ring-2 outline-none transition text-sm ${errors.password ? 'border-red-500 focus:ring-red-600' : 'border-gray-200 focus:ring-blue-600'}`} 
                type="password" 
                placeholder="••••••••" 
                {...register('password')}
              />
              {errors.password && <p className="text-red-500 text-xs mt-1">{errors.password.message}</p>}
            </div>
            
            {/* Show Specialization ONLY if Doctor Tab is active */}
            {isDoctorTab && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Specialization</label>
                <input 
                  className={`w-full px-4 py-3 bg-gray-50 border rounded-lg focus:ring-2 outline-none transition text-sm ${errors.specialization ? 'border-red-500 focus:ring-red-600' : 'border-gray-200 focus:ring-blue-600'}`} 
                  placeholder="e.g. Cardiologist" 
                  {...register('specialization')}
                />
                {errors.specialization && <p className="text-red-500 text-xs mt-1">{errors.specialization.message}</p>}
              </div>
            )}
            
            <button type="submit" className="w-full bg-blue-600 text-white font-bold py-3 rounded-lg hover:bg-blue-700 transition shadow-lg shadow-blue-200 mt-4">
              Create Account
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-gray-600">
            Already have an account? <Link to="/login" className="text-blue-600 font-bold hover:underline">Login here</Link>
          </p>
        </div>

        {/* Right Side: Image */}
        <div className="hidden md:flex w-1/2 bg-blue-50 relative flex-col justify-center items-center p-12">
          <img 
            src="https://images.unsplash.com/photo-1579684385127-1ef15d508118?auto=format&fit=crop&q=80&w=800" 
            alt="Medical Team" 
            className="w-full h-auto rounded-xl shadow-2xl object-cover relative z-10" 
          />
          <div className="mt-8 text-center relative z-10">
             <h3 className="text-xl font-bold text-gray-900">Secure & Confidential</h3>
             <p className="text-gray-600 mt-2 text-sm">Your medical records and appointments are completely private and protected.</p>
          </div>
        </div>
        
      </div>
    </div>
  );
};

export default Register;