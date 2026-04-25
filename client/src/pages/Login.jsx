import React from 'react';
import API from '../api';
import { useNavigate, Link } from 'react-router-dom';
import { FaGoogle, FaFacebookF } from 'react-icons/fa';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import toast from 'react-hot-toast';

// Import Firebase Authentication tools
import { auth, googleProvider, facebookProvider } from '../firebase';
import { signInWithPopup } from 'firebase/auth';

const Login = () => {
  const navigate = useNavigate();

  // Validation Schema
  const schema = yup.object().shape({
    email: yup.string().email('Invalid email format').required('Email is required'),
    password: yup.string().required('Password is required'),
  });

  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: yupResolver(schema),
    mode: 'onTouched',
  });

  // Standard Email/Password Login
  const onSubmit = async (data) => {
    try {
      const response = await API.post('/auth/login', data);
      localStorage.setItem('token', response.data.token);
      localStorage.setItem('user', JSON.stringify(response.data.user));
      toast.success('Logged in successfully!');
      navigate('/dashboard');
    } catch (err) { 
        toast.error(err.response?.data?.message || 'Login Failed'); 
    }
  };

  // Social Login Function (Google & Facebook)
  const handleSocialLogin = async (provider) => {
    try {
      // 1. Open the Google/Facebook Popup
      const result = await signInWithPopup(auth, provider);
      const user = result.user;
      
      // 2. Send the Google data to your Node.js backend
      const { data } = await API.post('/auth/social-login', {
        name: user.displayName,
        email: user.email,
        profilePic: user.photoURL
      });

      // 3. Save your JWT token and log the user in!
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      toast.success('Social Login Successful!');
      navigate('/dashboard');
      
    } catch (error) { 
      console.error(error);
      toast.error('Social Login Failed. Did you add your Firebase keys in firebase.js?'); 
    }
  };

  return (
    <div className="min-h-[calc(100vh-64px)] bg-gray-50 flex flex-col justify-center py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl w-full mx-auto bg-white rounded-2xl shadow-xl overflow-hidden flex flex-col md:flex-row">
        
        {/* Left Side: Form */}
        <div className="w-full md:w-1/2 p-8 md:p-12 lg:p-16 flex flex-col justify-center">
          <h2 className="text-3xl font-bold text-gray-900 mb-8">Login to PulseCare</h2>
          
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Email</label>
              <input 
                type="email" 
                placeholder="Email" 
                className={`w-full px-4 py-3 bg-gray-50 border rounded-lg focus:ring-2 outline-none transition ${errors.email ? 'border-red-500 focus:ring-red-600' : 'border-gray-200 focus:ring-blue-600'}`} 
                {...register('email')}
              />
              {errors.email && <p className="text-red-500 text-xs mt-1">{errors.email.message}</p>}
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Password</label>
              <input 
                type="password" 
                placeholder="Password" 
                className={`w-full px-4 py-3 bg-gray-50 border rounded-lg focus:ring-2 outline-none transition ${errors.password ? 'border-red-500 focus:ring-red-600' : 'border-gray-200 focus:ring-blue-600'}`} 
                {...register('password')}
              />
              {errors.password && <p className="text-red-500 text-xs mt-1">{errors.password.message}</p>}
            </div>
            
            <div className="flex justify-end">
              <a href="#" className="text-sm text-blue-600 font-semibold hover:underline">Forgot Password?</a>
            </div>

            <button type="submit" className="w-full bg-blue-600 text-white font-bold py-3 rounded-lg hover:bg-blue-700 transition shadow-lg shadow-blue-200">
              Login
            </button>
          </form>

          <div className="mt-8">
            <div className="relative">
              <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-gray-200"></div></div>
              <div className="relative flex justify-center text-sm"><span className="px-2 bg-white text-gray-500">or</span></div>
            </div>
            
            <div className="mt-6 grid grid-cols-2 gap-4">
              {/* GOOGLE BUTTON */}
              <button 
                type="button"
                onClick={() => handleSocialLogin(googleProvider)}
                className="flex items-center justify-center px-4 py-2 border border-gray-200 shadow-sm rounded-lg hover:bg-gray-50 transition"
              >
                <FaGoogle className="text-red-500 mr-2" /> <span className="text-sm font-semibold text-gray-700">Google</span>
              </button>
              
              {/* FACEBOOK BUTTON */}
              <button 
                type="button"
                onClick={() => handleSocialLogin(facebookProvider)}
                className="flex items-center justify-center px-4 py-2 border border-gray-200 shadow-sm rounded-lg hover:bg-gray-50 transition"
              >
                <FaFacebookF className="text-blue-600 mr-2" /> <span className="text-sm font-semibold text-gray-700">Facebook</span>
              </button>
            </div>
          </div>

          <p className="mt-8 text-center text-sm text-gray-600">
            Don't have an account? <Link to="/register" className="text-blue-600 font-bold hover:underline">Register</Link>
          </p>
        </div>

        {/* Right Side: Image */}
        <div className="hidden md:block w-1/2 bg-blue-50 relative">
          <img src="https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&q=80&w=800" alt="Doctor logging in" className="w-full h-full object-cover opacity-90" />
        </div>
      </div>
    </div>
  );
};

export default Login;