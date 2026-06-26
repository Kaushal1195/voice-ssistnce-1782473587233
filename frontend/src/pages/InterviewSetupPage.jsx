import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const InterviewSetupPage = () => {
  const [interviewType, setInterviewType] = useState('behavioral');
  const [jobRole, setJobRole] = useState('');
  const navigate = useNavigate();

  const handleStartInterview = () => {
    // In a real app, you'd send this to a backend to create an interview session
    // and get an ID. For this demo, we'll generate a dummy ID.
    const newInterviewId = `mock-${Date.now()}`;
    navigate(`/interview/${newInterviewId}`, { state: { interviewType, jobRole } });
  };

  return (
    <div className="max-w-2xl mx-auto bg-white p-8 rounded-lg shadow-xl mt-10">
      <h2 className="text-3xl font-bold text-gray-900 mb-6 text-center">Set Up Your Mock Interview</h2>

      <div className="mb-6">
        <label htmlFor="interviewType" className="block text-lg font-medium text-gray-700 mb-2">
          Select Interview Type:
        </label>
        <select
          id="interviewType"
          className="mt-1 block w-full pl-3 pr-10 py-3 text-base border-gray-300 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-lg rounded-md shadow-sm"
          value={interviewType}
          onChange={(e) => setInterviewType(e.target.value)}
        >
          <option value="behavioral">Behavioral Interview</option>
          <option value="technical">Technical Interview</option>
          <option value="general">General Interview</option>
          <option value="product-manager">Product Manager Interview</option>
          <option value="software-engineer">Software Engineer Interview</option>
        </select>
      </div>

      <div className="mb-8">
        <label htmlFor="jobRole" className="block text-lg font-medium text-gray-700 mb-2">
          Target Job Role (Optional):
        </label>
        <input
          type="text"
          id="jobRole"
          className="mt-1 block w-full px-4 py-3 border border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-lg"
          placeholder="e.g., Software Engineer, Marketing Manager"
          value={jobRole}
          onChange={(e) => setJobRole(e.target.value)}
        />
        <p className="mt-2 text-sm text-gray-500">
          Providing a job role helps tailor questions more specifically.
        </p>
      </div>

      <button
        onClick={handleStartInterview}
        className="w-full py-4 px-6 bg-blue-600 text-white text-xl font-semibold rounded-lg shadow-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors duration-200"
      >
        Start Interview
      </button>
    </div>
  );
};

export default InterviewSetupPage;
