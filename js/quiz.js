/**
 * ============================================
 * QUIZ CLASS
 * ============================================
 * 
 * This class manages the entire quiz game state.
 * 
 * PROPERTIES TO CREATE:
 * - category (string) - The selected category ID
 * - difficulty (string) - easy, medium, or hard
 * - numberOfQuestions (number) - How many questions
 * - playerName (string) - The player's name
 * - score (number) - Current score, starts at 0
 * - questions (array) - Questions from API, starts empty
 * - currentQuestionIndex (number) - Which question we're on, starts at 0
 * 
 * METHODS TO IMPLEMENT:
 * - constructor(category, difficulty, numberOfQuestions, playerName)
 * - async getQuestions() - Fetch questions from API
 * - buildApiUrl() - Create the API URL with parameters
 * - incrementScore() - Add 1 to score
 * - getCurrentQuestion() - Get the current question object
 * - nextQuestion() - Move to next question, return true/false
 * - isComplete() - Check if quiz is finished
 * - getScorePercentage() - Calculate percentage (0-100)
 * - saveHighScore() - Save to localStorage
 * - getHighScores() - Load from localStorage
 * - isHighScore() - Check if current score qualifies
 * - endQuiz() - Generate results screen HTML
 * 
 */

const HIGH_SCORES_KEY = 'quizHighScores';
const MAX_HIGH_SCORES = 10;

// Answers like "<br>" and player names must show as text, not run as HTML
export function escapeHtml(text) {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

export default class Quiz {
  constructor(category, difficulty, numberOfQuestions, playerName) {
    this.category = category;
    this.difficulty = difficulty;
    this.numberOfQuestions = numberOfQuestions;
    this.playerName = playerName;
    this.score = 0;
    this.questions = [];
    this.currentQuestionIndex = 0;
  }

  async getQuestions() {
    const response = await fetch(this.buildApiUrl());
    if (!response.ok) {
      throw new Error('Failed to load questions. Please try again.');
    }

    const data = await response.json();
    if (data.response_code !== 0) {
      throw new Error('Not enough questions for these options. Please try different ones.');
    }

    this.questions = data.results;
    return this.questions;
  }

  buildApiUrl() {
    const params = new URLSearchParams({
      amount: this.numberOfQuestions,
      difficulty: this.difficulty,
    });
    if (this.category) params.set('category', this.category);

    return `https://opentdb.com/api.php?${params}`;
  }

  incrementScore() {
    this.score++;
  }

  getCurrentQuestion() {
    return this.questions[this.currentQuestionIndex] ?? null;
  }

  nextQuestion() {
    this.currentQuestionIndex++;
    return !this.isComplete();
  }

  isComplete() {
    return this.currentQuestionIndex >= this.questions.length;
  }

  getScorePercentage() {
    return Math.round((this.score / this.numberOfQuestions) * 100);
  }

  saveHighScore() {
    const highScores = this.getHighScores();
    highScores.push({
      name: this.playerName,
      score: this.score,
      total: this.numberOfQuestions,
      percentage: this.getScorePercentage(),
      difficulty: this.difficulty,
      date: new Date().toISOString(),
    });
    highScores.sort((a, b) => b.percentage - a.percentage);

    localStorage.setItem(
      HIGH_SCORES_KEY,
      JSON.stringify(highScores.slice(0, MAX_HIGH_SCORES))
    );
  }

  getHighScores() {
    try {
      return JSON.parse(localStorage.getItem(HIGH_SCORES_KEY)) || [];
    } catch {
      return [];
    }
  }

  isHighScore() {
    const highScores = this.getHighScores();
    return (
      highScores.length < MAX_HIGH_SCORES ||
      this.getScorePercentage() > highScores.at(-1).percentage
    );
  }

  endQuiz() {
    const percentage = this.getScorePercentage();
    const isNewRecord = this.isHighScore();
    if (isNewRecord) this.saveHighScore();

    const medals = ['gold', 'silver', 'bronze'];
    const leaderboardItems = this.getHighScores()
      .map(
        (highScore, i) => `
          <li class="leaderboard-item ${medals[i] ?? ''}">
            <span class="leaderboard-rank">#${i + 1}</span>
            <span class="leaderboard-name">${escapeHtml(highScore.name)}</span>
            <span class="leaderboard-score">${highScore.percentage}%</span>
          </li>`
      )
      .join('');

    return `
      <div class="game-card results-card">
        <h2 class="results-title">Quiz Complete!</h2>
        <p class="results-score-display">${this.score}/${this.numberOfQuestions}</p>
        <p class="results-percentage">${percentage}% Accuracy</p>

        ${
          isNewRecord
            ? `<div class="new-record-badge">
                <i class="fa-solid fa-star"></i> New High Score!
              </div>`
            : ''
        }

        <div class="leaderboard">
          <h4 class="leaderboard-title">
            <i class="fa-solid fa-trophy"></i> Leaderboard
          </h4>
          <ul class="leaderboard-list">${leaderboardItems}</ul>
        </div>

        <div class="action-buttons">
          <button class="btn-restart">
            <i class="fa-solid fa-rotate-right"></i> Play Again
          </button>
        </div>
      </div>`;
  }
}
