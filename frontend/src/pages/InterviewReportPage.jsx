import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';

const InterviewReportPage = () => {
  const { id: interviewId } = useParams();
  const navigate = useNavigate();
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const storedReport = localStorage.getItem(`interviewReport-${interviewId}`);
    if (storedReport) {
      setReport(JSON.parse(storedReport));
    } else {
      setError("Report not found. Please ensure the interview was completed.");
    }
    setLoading(false);
  }, [interviewId]);

  if (loading) {
    return (
      <div className="text-center mt-10 text-xl text-gray-700">Loading report...</div>
    );
  }

  if (error) {
    return (
      <div className="text-center mt-10 text-xl text-red-600">
        <p>{error}</p>
        <button
          onClick={() => navigate('/history')}
          className="mt-6 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          Go to History
        </button>
      </div>
    );
  }

  if (!report) {
    return (
      <div className="text-center mt-10 text-xl text-gray-700">No report data available.</div>
    );
  }

  // Group log entries by question for specific feedback
  const groupedLog = [];
  let currentQuestionEntry = null;
  report.log.forEach(entry => {
    if (entry.type === 'question' && entry.speaker === 'AI') {
      if (currentQuestionEntry) {
        groupedLog.push(currentQuestionEntry);
      }
      currentQuestionEntry = { question: entry, answers: [], feedback: [] };
    } else if (currentQuestionEntry) {
      if (entry.type === 'answer' && entry.speaker === 'User') {
        currentQuestionEntry.answers.push(entry);
      } else if (entry.type === 'feedback' && entry.speaker === 'AI') {
        currentQuestionEntry.feedback.push(entry);
      }
    }
  });
  if (currentQuestionEntry) {
    groupedLog.push(currentQuestionEntry);
  }


  return (
    <div className="max-w-5xl mx-auto bg-white p-8 rounded-lg shadow-xl mt-10">
      <h2 className="text-4xl font-bold text-gray-900 mb-4 text-center">Interview Report</h2>
      <p className="text-xl text-gray-700 mb-2 text-center">
        <span className="font-semibold capitalize">{report.type} Interview</span> for <span className="font-semibold">{report.jobRole}</span>
      </p>
      <p className="text-md text-gray-500 mb-8 text-center">
        Date: {new Date(report.date).toLocaleDateString()} at {new Date(report.date).toLocaleTimeString()}
      </p>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
        <div className="bg-blue-50 p-6 rounded-lg shadow-sm border border-blue-200">
          <h3 className="text-lg font-semibold text-blue-800 mb-2">Overall Score</h3>
          <p className="text-5xl font-extrabold text-blue-600">{report.overallScore}%</p>
          <p className="text-sm text-blue-700 mt-2">Based on clarity, relevance, and completeness.</p>
        </div>
        <div className="bg-purple-50 p-6 rounded-lg shadow-sm border border-purple-200">
          <h3 className="text-lg font-semibold text-purple-800 mb-2">Key Strengths</h3>
          <ul className="list-disc list-inside text-purple-700 text-sm">
            <li>Clear articulation</li>
            <li>Good example usage</li>
            <li>Confident tone</li>
          </ul>
        </div>
        <div className="bg-red-50 p-6 rounded-lg shadow-sm border border-red-200">
          <h3 className="text-lg font-semibold text-red-800 mb-2">Areas for Improvement</h3>
          <ul className="list-disc list-inside text-red-700 text-sm">
            <li>Expand on impact of actions</li>
            <li>Reduce filler words</li>
            <li>Structure answers using STAR method</li>
          </ul>
        </div>
      </div>

      <h3 className="text-2xl font-bold text-gray-800 mb-6 border-b pb-2">Detailed Feedback</h3>
      {groupedLog.map((group, index) => (
        <div key={index} className="mb-8 p-6 bg-gray-50 rounded-lg shadow-sm border border-gray-200">
          <p className="text-lg font-semibold text-blue-700 mb-3">
            Question {index + 1}: {group.question.text}
          </p>
          {group.answers.map((answer, ansIndex) => (
            <div key={`ans-${ansIndex}`} className="mb-3 pl-4 border-l-4 border-green-300">
              <p className="font-medium text-gray-800">Your Answer:</p>
              <p className="text-gray-700 italic">{answer.text}</p>
            </div>
          ))}
          {group.feedback.map((feedback, fbIndex) => (
            <div key={`fb-${fbIndex}`} className="mt-4 pl-4 border-l-4 border-purple-300">
              <p className="font-medium text-gray-800">AI Feedback:</p>
              <p className="text-purple-700">{feedback.text}</p>
            </div>
          ))}
        </div>
      ))}

      <h3 className="text-2xl font-bold text-gray-800 mb-6 mt-10 border-b pb-2">Full Interview Transcript</h3>
      <div className="bg-gray-100 p-6 rounded-lg shadow-inner max-h-96 overflow-y-auto">
        {report.log.map((entry, index) => (
          <p key={index} className={`mb-2 text-sm ${entry.speaker === 'AI' ? 'text-blue-800' : 'text-green-800'}`}>
            <span className="font-semibold">{entry.speaker === 'AI' ? 'AI:' : 'You:'}</span> {entry.text}
          </p>
        ))}
      </div>

      <div className="mt-10 text-center">
        <button
          onClick={() => navigate('/history')}
          className="px-8 py-4 bg-blue-600 text-white text-lg font-semibold rounded-lg shadow-md hover:bg-blue-700 transition-colors duration-200"
        >
          Back to Interview History
        </button>
      </div>
    </div>
  );
};

export default InterviewReportPage;
