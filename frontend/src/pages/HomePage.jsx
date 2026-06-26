import React from 'react';
import { Link } from 'react-router-dom';

const HomePage = () => {
  return (
    <div className="flex flex-col items-center justify-center min-h-[calc(100vh-80px)] text-center p-4">
      <h1 className="text-5xl font-extrabold text-gray-900 mb-6 leading-tight">
        Master Your Interview with AI
      </h1>
      <p className="text-xl text-gray-700 mb-10 max-w-2xl">
        Practice, get real-time feedback, and track your progress to ace your next job interview.
      </p>
      <div className="flex space-x-6">
        <Link
          to="/setup-interview"
          className="px-8 py-4 bg-blue-600 text-white text-lg font-semibold rounded-full shadow-lg hover:bg-blue-700 transform hover:scale-105 transition-all duration-300 ease-in-out"
        >
          Start New Interview
        </Link>
        <Link
          to="/history"
          className="px-8 py-4 bg-gray-200 text-gray-800 text-lg font-semibold rounded-full shadow-lg hover:bg-gray-300 transform hover:scale-105 transition-all duration-300 ease-in-out"
        >
          View Interview History
        </Link>
      </div>
      <div className="mt-16 text-gray-600 text-sm">
        <p>Powered by advanced AI for realistic simulations and actionable feedback.</p>
      </div>
    </div>
  );
};

export default HomePage;
