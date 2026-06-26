/// <reference types="cypress" />

describe('Interview System Frontend Features', () => {
    beforeEach(() => {
        // Assume user is already logged in for these tests
        // This could involve setting a token in localStorage or mocking a login API call
        cy.visit('/dashboard'); // Or the appropriate starting page after login
        cy.intercept('GET', '/api/user/profile', { fixture: 'userProfile.json' }).as('getUserProfile');
        cy.intercept('GET', '/api/interview/types', { fixture: 'interviewTypes.json' }).as('getInterviewTypes');
    });

    // Feature: Start a Mock Interview
    it('should start a mock interview, display the first question, and indicate recording readiness', () => {
        const interviewType = 'Behavioral Interview';
        const firstQuestion = {
            id: 'q1',
            text: 'Tell me about a time you faced a challenge and how you overcame it.',
            audioUrl: '/audio/q1.mp3'
        };

        // Mock the API call to start an interview
        cy.intercept('POST', '/api/interview/start', {
            statusCode: 200,
            body: {
                interviewId: 'interview-123',
                currentQuestion: firstQuestion,
                status: 'in_progress'
            }
        }).as('startInterview');

        // Given a user is logged in and has selected an interview type
        cy.get('[data-cy="interview-type-select"]').select(interviewType);
        cy.get('[data-cy="start-interview-button"]').click();

        // When the user clicks "Start Interview"
        cy.wait('@startInterview').its('request.body.type').should('eq', interviewType);

        // Then the system should present the first interview question via natural-sounding audio,
        // display the question text on the screen, and indicate that it is ready to record the user's response.
        cy.get('[data-cy="current-question-text"]').should('be.visible').and('contain', firstQuestion.text);
        // Assert audio element is present and playing (or ready to play)
        cy.get('[data-cy="question-audio"]').should('have.attr', 'src', firstQuestion.audioUrl);
        // Assert recording indicator
        cy.get('[data-cy="recording-indicator"]').should('be.visible').and('contain', 'Recording...');
    });

    // Feature: User Responds to a Question (Frontend aspects)
    it('should transcribe user speech, display it, and show AI response', () => {
        const interviewId = 'interview-123';
        const userResponseText = 'I faced a challenge with a tight deadline, but I prioritized tasks and collaborated with my team to deliver on time.';
        const nextQuestion = {
            id: 'q2',
            text: 'That\'s a good example. Can you elaborate on your collaboration process?',
            audioUrl: '/audio/q2.mp3'
        };

        // Mock the API call for user response
        cy.intercept('POST', `/api/interview/${interviewId}/respond`, (req) => {
            expect(req.body.transcribedText).to.eq(userResponseText);
            req.reply({
                statusCode: 200,
                body: {
                    interviewId: interviewId,
                    userResponse: {
                        text: userResponseText,
                        evaluation: { clarity: 'good', relevance: 'high' }
                    },
                    aiResponse: {
                        type: 'next_question',
                        question: nextQuestion
                    },
                    status: 'in_progress'
                }
            });
        }).as('userRespond');

        // Given an interview is in progress, AI has asked a question, and system is recording
        // Set up initial state (e.g., by visiting the interview page directly with mocked data)
        cy.visit(`/interview/${interviewId}`);
        cy.get('[data-cy="current-question-text"]').should('be.visible'); // Assume a question is already displayed

        // When the user speaks their answer and then stops speaking (or indicates completion)
        // Simulate STT transcription appearing on screen
        cy.get('[data-cy="user-transcription-display"]').should('not.exist'); // Initially not present
        cy.get('[data-cy="recording-indicator"]').should('contain', 'Recording...');
        cy.get('[data-cy="user-transcription-input"]').type(userResponseText); // Simulate STT output
        cy.get('[data-cy="stop-recording-button"]').click(); // Simulate user stopping speech/recording

        // Then the system should:
        // 1. Transcribe the user's speech to text and display it on the screen.
        cy.get('[data-cy="user-transcription-display"]').should('be.visible').and('contain', userResponseText);
        cy.wait('@userRespond'); // Wait for the backend response

        // 3. Generate an appropriate AI response (next question) via natural-sounding audio and display its text.
        cy.get('[data-cy="current-question-text"]').should('be.visible').and('contain', nextQuestion.text);
        cy.get('[data-cy="question-audio"]').should('have.attr', 'src', nextQuestion.audioUrl);
        cy.get('[data-cy="recording-indicator"]').should('be.visible').and('contain', 'Recording...'); // Ready for next response
    });

    // Feature: Receive Post-Interview Feedback
    it('should display a comprehensive post-interview report', () => {
        const interviewId = 'interview-completed-456';
        const feedbackReport = {
            overallScore: 85,
            overallAssessment: 'Strong performance, good structure, but could add more specific metrics.',
            questionFeedback: [
                {
                    question: 'Tell me about yourself.',
                    userAnswer: 'I am a passionate software engineer...',
                    feedback: 'Good overview, but try to tailor it more to the specific role.',
                    clarity: 'Good',
                    relevance: 'High'
                },
                {
                    question: 'Why do you want to work here?',
                    userAnswer: 'I admire your company culture...',
                    feedback: 'Excellent research into the company, connect it to your skills.',
                    clarity: 'Excellent',
                    relevance: 'High'
                }
            ],
            transcript: [
                { speaker: 'AI', text: 'Tell me about yourself.' },
                { speaker: 'User', text: 'I am a passionate software engineer...' },
                { speaker: 'AI', text: 'Why do you want to work here?' },
                { speaker: 'User', text: 'I admire your company culture...' }
            ]
        };

        // Mock the API call to fetch feedback
        cy.intercept('GET', `/api/interview/${interviewId}/feedback`, {
            statusCode: 200,
            body: feedbackReport
        }).as('getFeedback');

        // Given a mock interview session has concluded
        // When the user navigates to the "Feedback" section for that interview
        cy.visit(`/interview/${interviewId}/feedback`);
        cy.wait('@getFeedback');

        // Then the system should display a comprehensive report including:
        // 1. An overall performance summary or score.
        cy.get('[data-cy="overall-score"]').should('be.visible').and('contain', feedbackReport.overallScore);
        cy.get('[data-cy="overall-assessment"]').should('be.visible').and('contain', feedbackReport.overallAssessment);

        // 2. Specific feedback points for each question
        cy.get('[data-cy="question-feedback-item"]').should('have.length', feedbackReport.questionFeedback.length);
        cy.get('[data-cy="question-feedback-item"]').eq(0).within(() => {
            cy.get('[data-cy="feedback-question"]').should('contain', feedbackReport.questionFeedback[0].question);
            cy.get('[data-cy="feedback-user-answer"]').should('contain', feedbackReport.questionFeedback[0].userAnswer);
            cy.get('[data-cy="feedback-points"]').should('contain', feedbackReport.questionFeedback[0].feedback);
            cy.get('[data-cy="feedback-clarity"]').should('contain', feedbackReport.questionFeedback[0].clarity);
        });

        // 3. The full transcript of the interview
        cy.get('[data-cy="interview-transcript"]').should('be.visible');
        cy.get('[data-cy="transcript-entry"]').should('have.length', feedbackReport.transcript.length);
        cy.get('[data-cy="transcript-entry"]').eq(0).should('contain', `${feedbackReport.transcript[0].speaker}: ${feedbackReport.transcript[0].text}`);
        cy.get('[data-cy="transcript-entry"]').eq(1).should('contain', `${feedbackReport.transcript[1].speaker}: ${feedbackReport.transcript[1].text}`);
    });

    // Feature: Review Past Interview Sessions
    it('should display a chronological list of past interviews and allow viewing details', () => {
        const userId = 'user-amy-123';
        const pastInterviews = [
            { id: 'int-001', title: 'Behavioral Interview - 2023-10-26', date: '2023-10-26T10:00:00Z', overallScore: 75 },
            { id: 'int-002', title: 'Technical Interview - 2023-11-01', date: '2023-11-01T14:30:00Z', overallScore: 80 },
            { id: 'int-003', title: 'General Interview - 2023-11-05', date: '2023-11-05T09:15:00Z', overallScore: 88 }
        ];

        // Mock the API call for interview history
        cy.intercept('GET', `/api/user/${userId}/interviews`, {
            statusCode: 200,
            body: pastInterviews
        }).as('getInterviewHistory');

        // Mock the API call for a specific interview's feedback (when clicked)
        cy.intercept('GET', `/api/interview/${pastInterviews[1].id}/feedback`, {
            statusCode: 200,
            body: {
                overallScore: pastInterviews[1].overallScore,
                overallAssessment: 'Good technical depth, but work on communication.',
                questionFeedback: [], // Simplified for this test
                transcript: [] // Simplified for this test
            }
        }).as('getSpecificInterviewFeedback');

        // Given a user has completed multiple mock interviews
        // When the user accesses their "Interview History" dashboard
        cy.visit(`/history`); // Assuming a history page
        cy.wait('@getInterviewHistory');

        // Then the system should display a chronological list of all past interviews
        cy.get('[data-cy="interview-history-list"]').should('be.visible');
        cy.get('[data-cy="interview-history-item"]').should('have.length', pastInterviews.length);

        // Check content and order (assuming chronological means latest first or oldest first, let's assume latest first for display)
        cy.get('[data-cy="interview-history-item"]').eq(0).should('contain', pastInterviews[2].title);
        cy.get('[data-cy="interview-history-item"]').eq(1).should('contain', pastInterviews[1].title);
        cy.get('[data-cy="interview-history-item"]').eq(2).should('contain', pastInterviews[0].title);

        // And allow the user to click on any entry to view its detailed feedback report
        cy.get('[data-cy="interview-history-item"]').eq(1).click(); // Click on the second item (Technical Interview)
        cy.wait('@getSpecificInterviewFeedback');
        cy.url().should('include', `/interview/${pastInterviews[1].id}/feedback`);
        cy.get('[data-cy="overall-score"]').should('contain', pastInterviews[1].overallScore);
    });
});
