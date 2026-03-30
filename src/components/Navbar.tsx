import React from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Cat, LogOut, User, Settings } from 'lucide-react';

const Navbar: React.FC = () => {
  const { currentUser, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  
  const handleLogout = () => {
    logout();
    navigate('/login');
  };
  
  return (
    <header className="bg-white shadow-sm fixed w-full z-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex justify-between h-16">
          <div className="flex items-center">
            <Link to="/" className="flex-shrink-0 flex items-center">
              <div className="bg-blue-600 p-1 rounded-md">
                <Cat className="h-6 w-6 text-white" />
              </div>
              <span className="ml-2 text-lg font-bold text-gray-800">PetClassifier</span>
            </Link>
          </div>
          
          <div className="flex items-center">
            {currentUser?.role === 'admin' && location.pathname !== '/admin' && (
              <Link 
                to="/admin" 
                className="mr-4 px-3 py-1 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-100"
              >
                <span className="flex items-center">
                  <Settings className="h-4 w-4 mr-1" />
                  Admin Dashboard
                </span>
              </Link>
            )}
            
            {currentUser?.role === 'user' && location.pathname !== '/' && (
              <Link 
                to="/" 
                className="mr-4 px-3 py-1 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-100"
              >
                <span className="flex items-center">
                  <User className="h-4 w-4 mr-1" />
                  User Dashboard
                </span>
              </Link>
            )}
            
            <div className="flex items-center">
              <div className="mr-3 text-sm font-medium text-gray-700">
                <span className="hidden sm:inline">Logged in as: </span>
                <span className="font-semibold">{currentUser?.username}</span>
                <span className="ml-1 px-2 py-0.5 text-xs rounded-full bg-gray-100">
                  {currentUser?.role}
                </span>
              </div>
              
              <button
                onClick={handleLogout}
                className="px-3 py-1 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-100 flex items-center"
              >
                <LogOut className="h-4 w-4 mr-1" />
                <span>Logout</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Navbar;