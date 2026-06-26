-- Enable UUID generation if not already enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create the 'users' table
CREATE TABLE IF NOT EXISTS users (
    user_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    profile_data JSONB DEFAULT '{}', -- Stores flexible user profile data (e.g., target job roles, industries)
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    last_login_at TIMESTAMP WITH TIME ZONE
);

-- Create the 'interview_types' table
CREATE TABLE IF NOT EXISTS interview_types (
    interview_type_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) UNIQUE NOT NULL,
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create the 'job_roles' table
CREATE TABLE IF NOT EXISTS job_roles (
    job_role_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) UNIQUE NOT NULL,
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create the 'interview_questions' table
CREATE TABLE IF NOT EXISTS interview_questions (
    question_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    interview_type_id UUID NOT NULL REFERENCES interview_types(interview_type_id) ON DELETE CASCADE,
    job_role_id UUID REFERENCES job_roles(job_role_id) ON DELETE SET NULL, -- Optional job role
    text TEXT NOT NULL,
    audio_url VARCHAR(255), -- URL to pre-recorded audio of the question
    expected_keywords TEXT[], -- Array of keywords for evaluation
    difficulty INT DEFAULT 1 CHECK (difficulty >= 1 AND difficulty <= 5),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (interview_type_id, text) -- Ensure unique questions per type
);

-- Create the 'interview_sessions' table
CREATE TABLE IF NOT EXISTS interview_sessions (
    session_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    interview_type_id UUID NOT NULL REFERENCES interview_types(interview_type_id) ON DELETE CASCADE,
    job_role_id UUID REFERENCES job_roles(job_role_id) ON DELETE SET NULL,
    started_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    ended_at TIMESTAMP WITH TIME ZONE,
    status VARCHAR(20) DEFAULT 'in_progress' CHECK (status IN ('in_progress', 'completed', 'aborted')),
    settings JSONB DEFAULT '{}', -- Stores session-specific settings (e.g., difficulty, question count)
    overall_score NUMERIC(5, 2),
    overall_feedback_summary TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create the 'interview_session_interactions' table
CREATE TABLE IF NOT EXISTS interview_session_interactions (
    interaction_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id UUID NOT NULL REFERENCES interview_sessions(session_id) ON DELETE CASCADE,
    sequence_number INT NOT NULL, -- Order of interaction within the session
    original_question_id UUID REFERENCES interview_questions(question_id) ON DELETE SET NULL, -- The specific question asked
    ai_question_text TEXT NOT NULL, -- The actual text of the question asked by AI (could be dynamic)
    ai_question_audio_url VARCHAR(255), -- URL to AI's question audio
    user_response_transcript TEXT, -- Transcribed text of user's response
    user_response_audio_url VARCHAR(255), -- URL to user's response audio
    user_response_nlu_data JSONB, -- Data from Natural Language Understanding of user's response
    ai_feedback_text TEXT, -- AI's feedback on user's response
    ai_feedback_audio_url VARCHAR(255), -- URL to AI's feedback audio
    evaluation_score NUMERIC(5, 2), -- Score for the user's response to this question
    evaluation_details JSONB, -- Detailed evaluation (e.g., clarity, relevance, keywords missed)
    interaction_start_time TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP, -- When AI asked the question
    user_response_end_time TIMESTAMP WITH TIME ZONE, -- When user finished speaking
    ai_response_start_time TIMESTAMP WITH TIME ZONE, -- When AI started processing user response
    ai_response_end_time TIMESTAMP WITH TIME ZONE, -- When AI finished generating next question/feedback
    latency_ms INT, -- Time taken for AI to process and respond
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (session_id, sequence_number)
);

-- Add some initial data for interview_types
INSERT INTO interview_types (name, description) VALUES
('Behavioral Interview', 'Focuses on past behavior to predict future performance.') ON CONFLICT (name) DO NOTHING,
('Technical Interview', 'Assesses technical skills and problem-solving abilities.') ON CONFLICT (name) DO NOTHING,
('General Interview', 'Covers broad topics and general fit.') ON CONFLICT (name) DO NOTHING,
('Product Manager Interview', 'Tests product sense, strategy, and execution.') ON CONFLICT (name) DO NOTHING,
('Software Engineer Interview', 'Evaluates coding, algorithms, and system design.') ON CONFLICT (name) DO NOTHING;

-- Add some initial data for job_roles
INSERT INTO job_roles (name, description) VALUES
('Software Engineer', 'Develops software applications.') ON CONFLICT (name) DO NOTHING,
('Product Manager', 'Defines product vision, strategy, and roadmap.') ON CONFLICT (name) DO NOTHING,
('Data Scientist', 'Analyzes and interprets complex data.') ON CONFLICT (name) DO NOTHING,
('Marketing Manager', 'Manages marketing campaigns and strategies.') ON CONFLICT (name) DO NOTHING;

-- Add some initial data for interview_questions
-- Behavioral Questions
INSERT INTO interview_questions (interview_type_id, text, expected_keywords) VALUES
((SELECT interview_type_id FROM interview_types WHERE name = 'Behavioral Interview'), 'Tell me about a time you faced a significant challenge at work. How did you handle it?', ARRAY['challenge', 'problem', 'solution', 'outcome', 'learn']) ON CONFLICT (interview_type_id, text) DO NOTHING,
((SELECT interview_type_id FROM interview_types WHERE name = 'Behavioral Interview'), 'Describe a situation where you had to work with a difficult colleague. How did you manage the relationship?', ARRAY['colleague', 'conflict', 'communication', 'resolution', 'teamwork']) ON CONFLICT (interview_type_id, text) DO NOTHING,
((SELECT interview_type_id FROM interview_types WHERE name = 'Behavioral Interview'), 'Give me an example of a time you failed. What did you learn from it?', ARRAY['failure', 'mistake', 'learn', 'improve', 'growth']) ON CONFLICT (interview_type_id, text) DO NOTHING;

-- Technical Questions (General)
INSERT INTO interview_questions (interview_type_id, text, expected_keywords) VALUES
((SELECT interview_type_id FROM interview_types WHERE name = 'Technical Interview'), 'Explain the difference between `let`, `const`, and `var` in JavaScript.', ARRAY['scope', 'hoisting', 'reassignment', 'redeclaration']) ON CONFLICT (interview_type_id, text) DO NOTHING,
((SELECT interview_type_id FROM interview_types WHERE name = 'Technical Interview'), 'What is a RESTful API? How would you design one for a simple blog application?', ARRAY['REST', 'API', 'stateless', 'resources', 'HTTP methods']) ON CONFLICT (interview_type_id, text) DO NOTHING;

-- Technical Questions (Software Engineer specific)
INSERT INTO interview_questions (interview_type_id, job_role_id, text, expected_keywords) VALUES
((SELECT interview_type_id FROM interview_types WHERE name = 'Software Engineer Interview'), (SELECT job_role_id FROM job_roles WHERE name = 'Software Engineer'), 'How would you optimize the performance of a React application?', ARRAY['memoization', 'virtual DOM', 'lazy loading', 'profiling', 'hooks']) ON CONFLICT (interview_type_id, text) DO NOTHING,
((SELECT interview_type_id FROM interview_types WHERE name = 'Software Engineer Interview'), (SELECT job_role_id FROM job_roles WHERE name = 'Software Engineer'), 'Explain the concept of ' || quote_literal('Big O') || ' notation and why it' || quote_literal('s important.', ARRAY['Big O', 'complexity', 'time', 'space', 'efficiency'])) ON CONFLICT (interview_type_id, text) DO NOTHING;

-- General Questions
INSERT INTO interview_questions (interview_type_id, text, expected_keywords) VALUES
((SELECT interview_type_id FROM interview_types WHERE name = 'General Interview'), 'Tell me about yourself.', ARRAY['experience', 'skills', 'goals', 'passion']) ON CONFLICT (interview_type_id, text) DO NOTHING,
((SELECT interview_type_id FROM interview_types WHERE name = 'General Interview'), 'What are your greatest strengths and weaknesses?', ARRAY['strengths', 'weaknesses', 'improve', 'develop']) ON CONFLICT (interview_type_id, text) DO NOTHING;
