import React from 'react';
import { Link } from 'react-router-dom';

const Header = () => {
  return (
    <header className="bg-gradient-to-r from-blue-600 to-purple-700 text-white p-4 shadow-md">
      <div className="container mx-auto flex justify-between items-center">
        <Link to="/" className="text-2xl font-bold tracking-wide">
          Voice Interview AI
        </Link>
        <nav>
          <ul className="flex space-x-4">
            <li>
              <Link to="/" className="hover:text-blue-200 transition-colors duration-200">Home</Link>
            </li>
            <li>
              <Link to="/history" className="hover:text-blue-200 transition-colors duration-200">History</Link>
            </li>
            {/* Add login/profile links later */}
            <li>
              <button className="bg-white text-blue-600 px-3 py-1 rounded-full text-sm font-semibold hover:bg-blue-100 transition-colors duration-200">
                Login
              </button>
            </li>
          </ul>
        </nav>
      </div>
    </header>
  );
};

export default Header;
