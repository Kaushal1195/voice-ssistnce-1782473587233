import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

const InterviewHistoryPage = () => {
  const [interviewHistory, setInterviewHistory] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    // In a real app, this would fetch from a backend API.
    // For this demo, we'll retrieve from local storage.
    const history = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key.startsWith('interviewReport-')) {
        try {
          const report = JSON.parse(localStorage.getItem(key));
          history.push(report);
        } catch (e) {
          console.error("Error parsing stored report:", e);
        }
      }
    }
    // Sort by date, newest first
    history.sort((a, b) => new Date(b.date) - new Date(a.date));
    setInterviewHistory(history);
  }, []);

  const handleViewReport = (id) => {
    navigate(`/report/${id}`);
  };

  return (
    <div className="max-w-4xl mx-auto bg-white p-8 rounded-lg shadow-xl mt-10">
      <h2 className="text-3xl font-bold text-gray-900 mb-8 text-center">Your Interview History</h2>

      {interviewHistory.length === 0 ? (
        <div className="text-center py-10 text-gray-600">
          <p className="text-lg mb-4">You haven't completed any mock interviews yet.</p>
          <button
            onClick={() => navigate('/setup-interview')}
            className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            Start Your First Interview
          </button>
        </div>
      ) : (
        <ul className="space-y-4">
          {interviewHistory.map((interview) => (
            <li
              key={interview.id}
              className="flex justify-between items-center bg-gray-50 p-5 rounded-lg shadow-sm border border-gray-200 hover:shadow-md transition-shadow duration-200"
            >
              <div>
                <p className="text-xl font-semibold text-gray-800">
                  <span className="capitalize">{interview.type} Interview</span> for {interview.jobRole}
                </p>
                <p className="text-gray-600 text-sm mt-1">
                  {new Date(interview.date).toLocaleDateString()} at {new Date(interview.date).toLocaleTimeString()}
                </p>
              </div>
              <button
                onClick={() => handleViewReport(interview.id)}
                className="px-5 py-2 bg-blue-500 text-white rounded-md hover:bg-blue-600 transition-colors duration-200"
              >
                View Report
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default InterviewHistoryPage;
