import React, { useState, useEffect, useRef } from 'react';
import { useParams, useLocation, useNavigate } from 'react-router-dom';

const mockInterviewQuestions = {
  behavioral: [
    { id: 1, question: "Tell me about a time you faced a significant challenge at work. How did you handle it?" },
    { id: 2, question: "Describe a situation where you had to work with a difficult colleague. How did you manage the relationship?" },
    { id: 3, question: "Give me an example of a time you failed. What did you learn from it?" },
    { id: 4, question: "Where do you see yourself in five years?" },
    { id: 5, question: "Why are you interested in this role/company?" },
  ],
  technical: [
    { id: 1, question: "Explain the difference between `let`, `const`, and `var` in JavaScript." },
    { id: 2, question: "Describe how a web browser works from the moment you type a URL until the page loads." },
    { id: 3, question: "What is a RESTful API? How would you design one for a simple blog application?" },
    { id: 4, question: "Explain the concept of 'Big O' notation and why it's important." },
    { id: 5, question: "How would you optimize the performance of a React application?" },
  ],
  general: [
    { id: 1, question: "Tell me about yourself." },
    { id: 2, question: "What are your greatest strengths and weaknesses?" },
    { id: 3, question: "Why are you looking for a new opportunity?" },
    { id: 4, question: "How do you handle pressure and stressful situations?" },
    { id: 5, question: "Do you have any questions for me?" },
  ],
};

const InterviewPage = () => {
  const { id: interviewId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { interviewType = 'general', jobRole = 'General' } = location.state || {};

  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [interviewLog, setInterviewLog] = useState([]); // Stores { speaker: 'AI'/'User', text: '...', type: 'question'/'answer'/'feedback' }
  const [userResponseInput, setUserResponseInput] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [interviewFinished, setInterviewFinished] = useState(false);

  const questions = mockInterviewQuestions[interviewType] || mockInterviewQuestions.general;
  const currentQuestion = questions[currentQuestionIndex];

  const audioRef = useRef(null); // For simulating AI audio

  // Simulate AI asking the first question
  useEffect(() => {
    if (currentQuestion && interviewLog.length === 0) {
      const firstQuestion = {
        speaker: 'AI',
        text: currentQuestion.question,
        type: 'question',
        timestamp: Date.now(),
      };
      setInterviewLog([firstQuestion]);
      // Simulate AI audio playback
      console.log(`AI Audio: "${currentQuestion.question}"`);
      // In a real app, you'd use TTS here.
    }
  }, [currentQuestion, interviewLog]);

  const handleStartRecording = () => {
    setIsRecording(true);
    setUserResponseInput(''); // Clear previous input
    console.log("Recording started...");
    // In a real app, start microphone input capture
  };

  const handleStopRecording = () => {
    setIsRecording(false);
    if (userResponseInput.trim() === '') {
      console.log("No speech detected or empty response.");
      // Edge case: User Silence/No Response
      const silenceFeedback = {
        speaker: 'AI',
        text: "It seems you didn't provide a response. Please try to answer the question.",
        type: 'feedback',
        timestamp: Date.now(),
      };
      setInterviewLog((prev) => [...prev, silenceFeedback]);
      return;
    }

    setIsProcessing(true);
    console.log("Recording stopped. Processing user response...");

    // Simulate STT and NLU processing (3-second latency)
    setTimeout(() => {
      const userAnswer = {
        speaker: 'User',
        text: userResponseInput,
        type: 'answer',
        timestamp: Date.now(),
      };
      setInterviewLog((prev) => [...prev, userAnswer]);

      // Simulate AI evaluation and response
      const aiFeedback = generateMockFeedback(currentQuestion.question, userResponseInput);
      const aiResponse = {
        speaker: 'AI',
        text: aiFeedback,
        type: 'feedback',
        timestamp: Date.now(),
      };

      setInterviewLog((prev) => [...prev, aiResponse]);
      console.log(`AI Audio: "${aiFeedback}"`); // Simulate AI audio playback

      setIsProcessing(false);
      setUserResponseInput(''); // Clear input after processing

      // Move to next question or end interview
      if (currentQuestionIndex < questions.length - 1) {
        setTimeout(() => { // Small delay before next question
          setCurrentQuestionIndex((prev) => prev + 1);
          const nextQuestion = questions[currentQuestionIndex + 1];
          setInterviewLog((prev) => [...prev, {
            speaker: 'AI',
            text: nextQuestion.question,
            type: 'question',
            timestamp: Date.now(),
          }]);
          console.log(`AI Audio: "${nextQuestion.question}"`);
        }, 1500);
      } else {
        setInterviewFinished(true);
        console.log("Interview finished!");
      }
    }, 3000); // Simulate 3-second latency
  };

  const generateMockFeedback = (question, answer) => {
    // Simple mock logic for feedback
    if (answer.length < 10) {
      return "Your answer was a bit brief. Could you elaborate further?";
    }
    if (answer.toLowerCase().includes("um") || answer.toLowerCase().includes("uh")) {
      return "Good points, but try to minimize filler words for better clarity.";
    }
    if (answer.toLowerCase().includes("i don't know")) {
      return "It's okay not to know everything, but try to articulate your thought process or what you would do to find out.";
    }
    if (question.includes("challenge") && !answer.includes("challenge")) {
      return "Your answer was clear, but ensure it directly addresses the 'challenge' aspect of the question.";
    }
    return "That was a clear and relevant response. Well done!";
  };

  const handleEndInterview = () => {
    setInterviewFinished(true);
  };

  const handleViewReport = () => {
    // Save the interview log to local storage or a global state for the report page
    localStorage.setItem(`interviewReport-${interviewId}`, JSON.stringify({
      id: interviewId,
      type: interviewType,
      jobRole: jobRole,
      date: new Date().toISOString(),
      log: interviewLog,
      overallScore: Math.floor(Math.random() * 20) + 80, // Dummy score
    }));
    navigate(`/report/${interviewId}`);
  };

  return (
    <div className="max-w-4xl mx-auto bg-white p-8 rounded-lg shadow-xl mt-10 flex flex-col h-[calc(100vh-180px)]">
      <h2 className="text-3xl font-bold text-gray-900 mb-4 text-center">
        Mock Interview: <span className="text-blue-600 capitalize">{interviewType}</span> for <span className="text-purple-600">{jobRole}</span>
      </h2>
      <p className="text-gray-600 text-center mb-6">Interview ID: {interviewId}</p>

      <div className="flex-grow overflow-y-auto border border-gray-200 rounded-lg p-4 mb-6 bg-gray-50">
        {interviewLog.map((entry, index) => (
          <div key={index} className={`mb-3 p-3 rounded-lg ${
            entry.speaker === 'AI' ? 'bg-blue-50 text-blue-900 border-l-4 border-blue-200' :
            entry.speaker === 'User' ? 'bg-green-50 text-green-900 border-l-4 border-green-200' :
            'bg-gray-100 text-gray-800'
          }`}>
            <p className="font-semibold text-sm mb-1">
              {entry.speaker === 'AI' ? 'AI Interviewer' : 'You'}
              <span className="text-gray-500 ml-2 text-xs">{new Date(entry.timestamp).toLocaleTimeString()}</span>
            </p>
            <p className="text-base">{entry.text}</p>
          </div>
        ))}
        {isProcessing && (
          <div className="mb-3 p-3 rounded-lg bg-yellow-50 text-yellow-900 border-l-4 border-yellow-200 animate-pulse">
            <p className="font-semibold text-sm mb-1">AI Interviewer</p>
            <p className="text-base">Processing your response...</p>
          </div>
        )}
      </div>

      {!interviewFinished && currentQuestion && (
        <div className="mt-auto">
          <p className="text-lg font-semibold text-gray-800 mb-3">
            Current Question ({currentQuestionIndex + 1}/{questions.length}):
          </p>
          <p className="text-xl text-gray-700 mb-4 p-3 bg-blue-100 rounded-md border border-blue-200">
            {currentQuestion.question}
          </p>

          <div className="flex items-center space-x-4 mb-4">
            <input
              type="text"
              className="flex-grow p-3 border border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 text-lg"
              placeholder={isRecording ? "Speak your answer..." : "Type your answer (for demo)"}
              value={userResponseInput}
              onChange={(e) => setUserResponseInput(e.target.value)}
              disabled={isProcessing || !isRecording}
            />
            <button
              onClick={isRecording ? handleStopRecording : handleStartRecording}
              disabled={isProcessing}
              className={`px-6 py-3 rounded-full text-white font-semibold shadow-md transition-all duration-200 ${
                isRecording ? 'bg-red-500 hover:bg-red-600' : 'bg-green-500 hover:bg-green-600'
              } ${isProcessing ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              {isRecording ? (
                <span className="flex items-center">
                  <svg className="animate-pulse h-5 w-5 mr-2" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M7 4a3 3 0 016 0v4a3 3 0 11-6 0V4zm4 10.93A7.001 7.001 0 0017 8a1 1 0 10-2 0A5 5 0 015 8a1 1 0 00-2 0 7.001 7.001 0 006 6.93V17H6a1 1 0 100 2h8a1 1 0 100-2h-3v-2.07z" clipRule="evenodd" />
                  </svg>
                  Stop Speaking
                </span>
              ) : (
                <span className="flex items-center">
                  <svg className="h-5 w-5 mr-2" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M7 4a3 3 0 016 0v4a3 3 0 11-6 0V4zm4 10.93A7.001 7.001 0 0017 8a1 1 0 10-2 0A5 5 0 015 8a1 1 0 00-2 0 7.001 7.001 0 006 6.93V17H6a1 1 0 100 2h8a1 1 0 100-2h-3v-2.07z" clipRule="evenodd" />
                  </svg>
                  Start Speaking
                </span>
              )}
            </button>
          </div>
          {isProcessing && (
            <p className="text-center text-blue-600 text-sm animate-pulse">AI is listening and thinking...</p>
          )}
        </div>
      )}

      {interviewFinished && (
        <div className="mt-auto text-center">
          <p className="text-2xl font-bold text-green-700 mb-4">Interview Completed!</p>
          <button
            onClick={handleViewReport}
            className="px-8 py-4 bg-blue-600 text-white text-lg font-semibold rounded-lg shadow-md hover:bg-blue-700 transition-colors duration-200"
          >
            View Interview Report
          </button>
        </div>
      )}
    </div>
  );
};

export default InterviewPage;
