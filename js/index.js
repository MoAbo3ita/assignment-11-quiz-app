/**
 * ============================================
 * MAIN ENTRY POINT (index.js)
 * ============================================
 * 
 * This file is the starting point of your application.
 * It handles:
 * - Getting DOM elements
 * - Form validation
 * - Starting the quiz
 * - Loading/error states
 * 
 * DOM ELEMENTS TO GET:
 * - quizOptionsForm: #quizOptions
 * - playerNameInput: #playerName
 * - categoryInput: #categoryMenu
 * - difficultyOptions: #difficultyOptions
 * - questionsNumber: #questionsNumber
 * - startQuizBtn: #startQuiz
 * - questionsContainer: .questions-container
 * 
 * FUNCTIONS TO IMPLEMENT:
 * - showLoading() - Display loading spinner
 * - hideLoading() - Remove loading spinner
 * - showError(message) - Display error card
 * - validateForm() - Check if form is valid
 * - showFormError(message) - Show error on form
 * - resetToStart() - Reset to initial state
 * - startQuiz() - Main function to start quiz
 */

import Quiz from './quiz.js';
import Question from './question.js';

const quizOptionsForm = document.getElementById('quizOptions');
const playerNameInput = document.getElementById('playerName');
const categoryInput = document.getElementById('categoryMenu');
const difficultyOptions = document.getElementById('difficultyOptions');
const questionsNumber = document.getElementById('questionsNumber');
const startQuizBtn = document.getElementById('startQuiz');
const questionsContainer = document.querySelector('.questions-container');

let currentQuiz = null;

function showLoading() {
  questionsContainer.innerHTML = `
    <div class="loading-overlay">
      <div class="loading-spinner"></div>
      <p class="loading-text">Loading Questions...</p>
    </div>`;
}

function hideLoading() {
  questionsContainer.querySelector('.loading-overlay')?.remove();
}

function showError(message) {
  questionsContainer.innerHTML = `
    <div class="game-card error-card">
      <div class="error-icon">
        <i class="fa-solid fa-triangle-exclamation"></i>
      </div>
      <h3 class="error-title">Oops! Something went wrong</h3>
      <p class="error-message">${message}</p>
      <button class="btn-play retry-btn">
        <i class="fa-solid fa-rotate-right"></i> Try Again
      </button>
    </div>`;
  questionsContainer
    .querySelector('.retry-btn')
    .addEventListener('click', resetToStart);
}

function validateForm() {
  if (!questionsNumber.value) {
    return { isValid: false, error: 'Please enter the number of questions.' };
  }

  const value = Number(questionsNumber.value);
  if (value < 1) {
    return { isValid: false, error: 'Minimum number of questions is 1.' };
  }
  if (value > 50) {
    return { isValid: false, error: 'Maximum number of questions is 50.' };
  }
  return { isValid: true, error: null };
}

function showFormError(message) {
  quizOptionsForm.querySelector('.form-error')?.remove();

  const errorDiv = document.createElement('div');
  errorDiv.className = 'form-error';
  errorDiv.innerHTML = `<i class="fa-solid fa-circle-exclamation"></i> ${message}`;
  startQuizBtn.before(errorDiv);

  setTimeout(() => {
    errorDiv.style.transition = 'opacity 0.3s ease';
    errorDiv.style.opacity = '0';
    setTimeout(() => errorDiv.remove(), 300);
  }, 3000);
}

function resetToStart() {
  questionsContainer.innerHTML = '';
  quizOptionsForm.reset();
  quizOptionsForm.classList.remove('hidden');
  currentQuiz = null;
}

async function startQuiz() {
  const { isValid, error } = validateForm();
  if (!isValid) {
    showFormError(error);
    return;
  }

  currentQuiz = new Quiz(
    categoryInput.value,
    difficultyOptions.value,
    Math.floor(questionsNumber.value),
    playerNameInput.value.trim() || 'Player'
  );

  quizOptionsForm.classList.add('hidden');
  showLoading();

  try {
    const questions = await currentQuiz.getQuestions();
    hideLoading();
    if (!questions.length) throw new Error('No questions found. Please try again.');

    new Question(currentQuiz, questionsContainer, resetToStart).displayQuestion();
  } catch (error) {
    hideLoading();
    showError(error.message);
  }
}

startQuizBtn.addEventListener('click', startQuiz);
questionsNumber.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') startQuiz();
});
