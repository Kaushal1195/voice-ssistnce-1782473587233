const request = require('supertest');
// Assuming your Express app or similar backend entry point is exported as 'app'
// For a real application, you'd import your actual app instance.
// For this example, we'll mock a simple Express app.
const express = require('express');
const bodyParser = require('body-parser');
const app = express();
app.use(bodyParser.json());

// Mock external services
const mockNLUService = {
    processText: jest.fn((text) => {
        if (text.includes('challenge')) {
            return { intent: 'experience_challenge', entities: [{ type: 'challenge', value: 'tight deadline' }], sentiment: 'neutral' };
        }
        if (text.includes('collaboration')) {
            return { intent: 'collaboration_details', entities: [{ type: 'process', value: 'teamwork' }], sentiment: 'positive' };
        }
        if (text.includes('irrelevant')) {
            return { intent: 'off_topic', entities: [], sentiment: 'negative' };
        }
        return { intent: 'general_answer', entities: [], sentiment: 'neutral' };
    }),
};

const mockAIEvaluationService = {
    evaluateResponse: jest.fn((question, nluResult) => {
        if (nluResult.intent === 'experience_challenge' && question.includes('challenge')) {
            return { score: 80, feedback: 'Good example, clear resolution.', nextAction: 'follow_up' };
        }
        if (nluResult.intent === 'collaboration_details' && question.includes('collaboration')) {
            return { score: 85, feedback: 'Detailed explanation of teamwork.', nextAction: 'next_question' };
        }
        if (nluResult.intent === 'off_topic') {
            return { score: 20, feedback: 'Response was off-topic.', nextAction: 'redirect' };
        }
        return { score: 60, feedback: 'Adequate, but could be more specific.', nextAction: 'next_question' };
    }),
};

const mockNLGService = {
    generateResponse: jest.fn((evaluationResult, currentQuestion) => {
        if (evaluationResult.nextAction === 'follow_up') {
            return { type: 'next_question', text: 'That\'s a good example. Can you elaborate on your collaboration process?', audioUrl: '/audio/q2.mp3' };
        }
        if (evaluationResult.nextAction === 'redirect') {
            return { type: 'feedback', text: 'Let\'s refocus on the question about your experience.', audioUrl: '/audio/redirect.mp3' };
        }
        return { type: 'next_question', text: 'Thank you. Next question: What are your strengths?', audioUrl: '/audio/q3.mp3' };
    }),
};

// Mock database or in-memory store for interviews
let interviews = {};
let interviewCounter = 0;

// Mock API Endpoints (simplified for testing purposes)
app.post('/api/interview/start', (req, res) => {
    const { type } = req.body;
    interviewCounter++;
    const interviewId = `interview-${interviewCounter}`;
    const firstQuestion = {
        id: 'q1',
        text: 'Tell me about a time you faced a challenge and how you overcame it.',
        audioUrl: '/audio/q1.mp3'
    };
    interviews[interviewId] = {
        id: interviewId,
        type: type,
        status: 'in_progress',
        questions: [firstQuestion],
        userResponses: [],
        feedbackReport: null,
        startTime: new Date().toISOString()
    };
    res.status(200).json({ interviewId, currentQuestion: firstQuestion, status: 'in_progress' });
});

app.post('/api/interview/:id/respond', async (req, res) => {
    const { id } = req.params;
    const { transcribedText } = req.body;
    const interview = interviews[id];

    if (!interview || interview.status !== 'in_progress') {
        return res.status(404).json({ message: 'Interview not found or not in progress.' });
    }

    const currentQuestion = interview.questions[interview.userResponses.length];

    const startTime = process.hrtime.bigint();

    // 2. Process the transcribed text using NLU
    const nluResult = mockNLUService.processText(transcribedText);

    // 3. AI Evaluation & Logic
    const evaluationResult = mockAIEvaluationService.evaluateResponse(currentQuestion.text, nluResult);

    // 4. Generate AI response (NLG)
    const aiResponse = mockNLGService.generateResponse(evaluationResult, currentQuestion.text);

    const endTime = process.hrtime.bigint();
    const latencyMs = Number(endTime - startTime) / 1_000_000; // Convert nanoseconds to milliseconds

    interview.userResponses.push({
        questionId: currentQuestion.id,
        text: transcribedText,
        nlu: nluResult,
        evaluation: evaluationResult,
        aiResponse: aiResponse,
        latency: latencyMs // Store latency for potential post-analysis
    });

    if (aiResponse.type === 'next_question') {
        interview.questions.push(aiResponse.question); // Add new question to interview history
    }

    // Simulate interview conclusion after a few questions
    if (interview.userResponses.length >= 2) { // For simplicity, conclude after 2 responses
        interview.status = 'completed';
        // Generate a simple feedback report for testing
        interview.feedbackReport = {
            overallScore: evaluationResult.score, // Simplified
            overallAssessment: 'Interview concluded. Review feedback.',
            questionFeedback: interview.userResponses.map(ur => ({
                question: interview.questions.find(q => q.id === ur.questionId).text,
                userAnswer: ur.text,
                feedback: ur.evaluation.feedback,
                clarity: ur.nlu.sentiment === 'positive' ? 'Good' : 'Needs Improvement',
                relevance: ur.evaluation.score > 50 ? 'High' : 'Low'
            })),
            transcript: interview.userResponses.flatMap((ur, index) => [
                { speaker: 'AI', text: interview.questions[index].text },
                { speaker: 'User', text: ur.text }
            ])
        };
    }

    res.status(200).json({
        interviewId: id,
        userResponse: { text: transcribedText, evaluation: evaluationResult },
        aiResponse: aiResponse,
        status: interview.status,
        latency: latencyMs // Return latency for direct testing
    });
});

app.get('/api/interview/:id/feedback', (req, res) => {
    const { id } = req.params;
    const interview = interviews[id];

    if (!interview || interview.status !== 'completed') {
        return res.status(404).json({ message: 'Interview not found or not completed.' });
    }
    res.status(200).json(interview.feedbackReport);
});

app.get('/api/user/:userId/interviews', (req, res) => {
    const { userId } = req.params;
    // In a real app, filter by userId. Here, return all completed for simplicity.
    const userInterviews = Object.values(interviews)
        .filter(int => int.status === 'completed')
        .map(int => ({
            id: int.id,
            title: `${int.type} - ${new Date(int.startTime).toLocaleDateString()}`,
            date: int.startTime,
            overallScore: int.feedbackReport ? int.feedbackReport.overallScore : null
        }))
        .sort((a, b) => new Date(b.date) - new Date(a.date)); // Latest first
    res.status(200).json(userInterviews);
});


describe('Interview System Backend Features', () => {
    beforeEach(() => {
        // Reset mocks and in-memory data before each test
        mockNLUService.processText.mockClear();
        mockAIEvaluationService.evaluateResponse.mockClear();
        mockNLGService.generateResponse.mockClear();
        interviews = {};
        interviewCounter = 0;
    });

    // Feature: User Responds to a Question (Backend aspects)
    describe('POST /api/interview/:id/respond', () => {
        let interviewId;
        beforeEach(async () => {
            // Start an interview to get an ID
            const res = await request(app)
                .post('/api/interview/start')
                .send({ type: 'Behavioral Interview' });
            interviewId = res.body.interviewId;
        });

        it('should process user response, evaluate it, and generate AI response', async () => {
            const userResponseText = 'I faced a challenge with a tight deadline, but I overcame it by prioritizing tasks.';
            const currentQuestion = 'Tell me about a time you faced a challenge and how you overcame it.';

            const res = await request(app)
                .post(`/api/interview/${interviewId}/respond`)
                .send({ transcribedText: userResponseText });

            expect(res.statusCode).toEqual(200);
            expect(res.body).toHaveProperty('interviewId', interviewId);
            expect(res.body.userResponse.text).toEqual(userResponseText);
            expect(res.body.userResponse.evaluation).toHaveProperty('score');
            expect(res.body.aiResponse).toHaveProperty('type', 'next_question');
            expect(res.body.aiResponse).toHaveProperty('text');
            expect(res.body.aiResponse).toHaveProperty('audioUrl');
            expect(res.body).toHaveProperty('status', 'in_progress');

            // Verify mock services were called
            expect(mockNLUService.processText).toHaveBeenCalledWith(userResponseText);
            expect(mockAIEvaluationService.evaluateResponse).toHaveBeenCalledWith(
                currentQuestion,
                expect.objectContaining({ intent: 'experience_challenge' })
            );
            expect(mockNLGService.generateResponse).toHaveBeenCalledWith(
                expect.objectContaining({ nextAction: 'follow_up' }),
                currentQuestion
            );
        });

        it('should meet the latency requirement for AI response generation', async () => {
            const userResponseText = 'My collaboration process involves daily stand-ups and using project management tools.';

            const res = await request(app)
                .post(`/api/interview/${interviewId}/respond`)
                .send({ transcribedText: userResponseText });

            expect(res.statusCode).toEqual(200);
            expect(res.body).toHaveProperty('latency');
            // The total latency from user stopping speech to AI starting its response should be less than 3 seconds (3000 ms).
            // This test checks the backend processing time. Frontend would add network/rendering time.
            expect(res.body.latency).toBeLessThan(3000);
        });

        it('should handle off-topic responses gracefully', async () => {
            const offTopicResponse = 'This is completely irrelevant to the question.';
            const currentQuestion = 'Tell me about a time you faced a challenge and how you overcame it.';

            // Mock NLU to return off_topic intent
            mockNLUService.processText.mockReturnValueOnce({ intent: 'off_topic', entities: [], sentiment: 'negative' });
            mockAIEvaluationService.evaluateResponse.mockReturnValueOnce({ score: 20, feedback: 'Response was off-topic.', nextAction: 'redirect' });
            mockNLGService.generateResponse.mockReturnValueOnce({ type: 'feedback', text: 'Let\'s refocus on the question about your experience.', audioUrl: '/audio/redirect.mp3' });


            const res = await request(app)
                .post(`/api/interview/${interviewId}/respond`)
                .send({ transcribedText: offTopicResponse });

            expect(res.statusCode).toEqual(200);
            expect(res.body.userResponse.evaluation.feedback).toContain('off-topic');
            expect(res.body.aiResponse.type).toEqual('feedback');
            expect(res.body.aiResponse.text).toContain('refocus');
            expect(mockNLUService.processText).toHaveBeenCalledWith(offTopicResponse);
            expect(mockAIEvaluationService.evaluateResponse).toHaveBeenCalledWith(
                currentQuestion,
                expect.objectContaining({ intent: 'off_topic' })
            );
            expect(mockNLGService.generateResponse).toHaveBeenCalledWith(
                expect.objectContaining({ nextAction: 'redirect' }),
                currentQuestion
            );
        });
    });

    // Feature: Receive Post-Interview Feedback (Backend aspects)
    describe('GET /api/interview/:id/feedback', () => {
        let completedInterviewId;
        beforeEach(async () => {
            // Simulate a completed interview
            const startRes = await request(app)
                .post('/api/interview/start')
                .send({ type: 'General Interview' });
            completedInterviewId = startRes.body.interviewId;

            await request(app)
                .post(`/api/interview/${completedInterviewId}/respond`)
                .send({ transcribedText: 'My first answer.' });
            await request(app)
                .post(`/api/interview/${completedInterviewId}/respond`)
                .send({ transcribedText: 'My second answer.' });
            // At this point, the mock logic in /respond should mark it as 'completed'
        });

        it('should return a comprehensive feedback report for a completed interview', async () => {
            const res = await request(app)
                .get(`/api/interview/${completedInterviewId}/feedback`);

            expect(res.statusCode).toEqual(200);
            expect(res.body).toHaveProperty('overallScore');
            expect(res.body).toHaveProperty('overallAssessment');
            expect(res.body).toHaveProperty('questionFeedback');
            expect(Array.isArray(res.body.questionFeedback)).toBe(true);
            expect(res.body.questionFeedback.length).toBeGreaterThan(0);
            expect(res.body.questionFeedback[0]).toHaveProperty('question');
            expect(res.body.questionFeedback[0]).toHaveProperty('userAnswer');
            expect(res.body.questionFeedback[0]).toHaveProperty('feedback');
            expect(res.body).toHaveProperty('transcript');
            expect(Array.isArray(res.body.transcript)).toBe(true);
            expect(res.body.transcript.length).toBeGreaterThan(0);
            expect(res.body.transcript[0]).toHaveProperty('speaker');
            expect(res.body.transcript[0]).toHaveProperty('text');
        });

        it('should return 404 if interview is not found or not completed', async () => {
            const nonExistentId = 'non-existent-id';
            const inProgressId = 'interview-in-progress-123'; // Assuming an interview exists but is not completed

            // Create an in-progress interview
            const startRes = await request(app)
                .post('/api/interview/start')
                .send({ type: 'Technical Interview' });
            const inProgressInterviewId = startRes.body.interviewId;

            const resNonExistent = await request(app)
                .get(`/api/interview/${nonExistentId}/feedback`);
            expect(resNonExistent.statusCode).toEqual(404);

            const resInProgress = await request(app)
                .get(`/api/interview/${inProgressInterviewId}/feedback`);
            expect(resInProgress.statusCode).toEqual(404);
        });
    });

    // Feature: Review Past Interview Sessions (Backend aspects)
    describe('GET /api/user/:userId/interviews', () => {
        const userId = 'amy-123';
        beforeEach(async () => {
            // Simulate multiple completed interviews for the user
            await request(app).post('/api/interview/start').send({ type: 'Behavioral Interview' });
            await request(app).post(`/api/interview/interview-1/respond`).send({ transcribedText: 'ans1' });
            await request(app).post(`/api/interview/interview-1/respond`).send({ transcribedText: 'ans2' }); // Completes interview-1

            await request(app).post('/api/interview/start').send({ type: 'Technical Interview' });
            await request(app).post(`/api/interview/interview-2/respond`).send({ transcribedText: 'tech_ans1' });
            await request(app).post(`/api/interview/interview-2/respond`).send({ transcribedText: 'tech_ans2' }); // Completes interview-2

            // Simulate an in-progress interview that should not appear
            await request(app).post('/api/interview/start').send({ type: 'General Interview' });
            await request(app).post(`/api/interview/interview-3/respond`).send({ transcribedText: 'gen_ans1' }); // Still in progress
        });

        it('should return a chronological list of all completed past interviews for a user', async () => {
            const res = await request(app)
                .get(`/api/user/${userId}/interviews`);

            expect(res.statusCode).toEqual(200);
            expect(Array.isArray(res.body)).toBe(true);
            expect(res.body.length).toEqual(2); // Only completed interviews

            // Check structure of each item
            expect(res.body[0]).toHaveProperty('id');
            expect(res.body[0]).toHaveProperty('title');
            expect(res.body[0]).toHaveProperty('date');
            expect(res.body[0]).toHaveProperty('overallScore');

            // Check chronological order (latest first)
            const date1 = new Date(res.body[0].date);
            const date2 = new Date(res.body[1].date);
            expect(date1.getTime()).toBeGreaterThan(date2.getTime());

            // Check titles
            expect(res.body[0].title).toContain('Technical Interview');
            expect(res.body[1].title).toContain('Behavioral Interview');
        });

        it('should return an empty array if no completed interviews exist for the user', async () => {
            interviews = {}; // Clear all interviews
            interviewCounter = 0;

            const res = await request(app)
                .get(`/api/user/${userId}/interviews`);

            expect(res.statusCode).toEqual(200);
            expect(Array.isArray(res.body)).toBe(true);
            expect(res.body.length).toEqual(0);
        });
    });
});
