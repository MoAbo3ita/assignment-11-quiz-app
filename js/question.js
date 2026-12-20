/**
 * ============================================
 * QUESTION CLASS
 * ============================================
 * 
 * This class handles displaying and interacting with a single question.
 * 
 * PROPERTIES TO CREATE:
 * - quiz (Quiz) - Reference to the Quiz instance
 * - container (HTMLElement) - DOM element to render into
 * - onQuizEnd (Function) - Callback when quiz ends
 * - questionData (object) - Current question from quiz.getCurrentQuestion()
 * - index (number) - Current question index
 * - question (string) - The decoded question text
 * - correctAnswer (string) - The decoded correct answer
 * - category (string) - The decoded category name
 * - wrongAnswers (array) - Decoded incorrect answers
 * - allAnswers (array) - Shuffled array of all answers
 * - answered (boolean) - Has user answered? Starts false
 * - timerInterval (number) - The setInterval ID
 * - timeRemaining (number) - Seconds left, starts at 15 seconds
 * 
 * METHODS TO IMPLEMENT:
 * - constructor(quiz, container, onQuizEnd)
 * - decodeHtml(html) - Decode HTML entities like &amp;
 * - shuffleAnswers() - Shuffle answers randomly
 * - getProgress() - Calculate progress percentage
 * - displayQuestion() - Render the question HTML
 * - addEventListeners() - Add click handlers to answers
 * - removeEventListeners() - Cleanup handlers
 * - startTimer() - Start countdown
 * - stopTimer() - Stop countdown
 * - handleTimeUp() - When timer reaches 0
 * - checkAnswer(choiceElement) - Check if answer is correct
 * - highlightCorrectAnswer() - Show correct answer
 * - getNextQuestion() - Load next or show results
 * - animateQuestion(duration) - Transition to next
 * 
 * HTML ENTITIES:
 * The API returns text with HTML entities like:
 * - &amp; should become &
 * - &quot; should become "
 * - &#039; should become '
 * 
 * Use this trick to decode:
 * const doc = new DOMParser().parseFromString(html, 'text/html');
 * return doc.documentElement.textContent;
 * 
 * SHUFFLE ALGORITHM (Fisher-Yates):
 * for (let i = array.length - 1; i > 0; i--) {
 *   const j = Math.floor(Math.random() * (i + 1));
 *   [array[i], array[j]] = [array[j], array[i]];
 * }
 */

import { escapeHtml } from './quiz.js';

const QUESTION_TIME = 15;
const WARNING_TIME = 10;
const TRANSITION_DELAY = 1500;
const EXIT_DURATION = 400; // same as the cardExit animation in style.css

const DIFFICULTY_ICONS = {
  easy: 'fa-face-smile',
  medium: 'fa-face-meh',
  hard: 'fa-skull',
};

let audioContext;

export default class Question {
  constructor(quiz, container, onQuizEnd) {
    this.quiz = quiz;
    this.container = container;
    this.onQuizEnd = onQuizEnd;
    this.questionData = quiz.getCurrentQuestion();
    this.index = quiz.currentQuestionIndex;
    this.question = this.decodeHtml(this.questionData.question);
    this.correctAnswer = this.decodeHtml(this.questionData.correct_answer);
    this.category = this.decodeHtml(this.questionData.category);
    this.wrongAnswers = this.questionData.incorrect_answers.map((answer) =>
      this.decodeHtml(answer)
    );
    this.allAnswers = this.shuffleAnswers();
    this.answered = false;
    this.timerInterval = null;
    this.timeRemaining = QUESTION_TIME;
  }

  decodeHtml(html) {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    return doc.documentElement.textContent;
  }

  shuffleAnswers() {
    const answers = [...this.wrongAnswers, this.correctAnswer];
    for (let i = answers.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [answers[i], answers[j]] = [answers[j], answers[i]];
    }
    return answers;
  }

  getProgress() {
    return Math.round(((this.index + 1) / this.quiz.numberOfQuestions) * 100);
  }

  displayQuestion() {
    const { difficulty, numberOfQuestions, score } = this.quiz;
    const counter = `${this.index + 1}/${numberOfQuestions}`;
    const answerButtons = this.allAnswers
      .map(
        (answer, i) => `
          <button class="answer-btn" data-answer="${escapeHtml(answer)}">
            <span class="answer-key">${i + 1}</span>
            <span class="answer-text">${escapeHtml(answer)}</span>
          </button>`
      )
      .join('');

    this.container.innerHTML = `
      <div class="game-card question-card">
        <div class="xp-bar-container">
          <div class="xp-bar-header">
            <span class="xp-label"><i class="fa-solid fa-bolt"></i> Progress</span>
            <span class="xp-value">Question ${counter}</span>
          </div>
          <div class="xp-bar">
            <div class="xp-bar-fill" style="width: ${this.getProgress()}%"></div>
          </div>
        </div>

        <div class="stats-row">
          <div class="stat-badge category">
            <i class="fa-solid fa-bookmark"></i>
            <span>${escapeHtml(this.category)}</span>
          </div>
          <div class="stat-badge difficulty ${difficulty}">
            <i class="fa-solid ${DIFFICULTY_ICONS[difficulty]}"></i>
            <span>${difficulty}</span>
          </div>
          <div class="stat-badge timer">
            <i class="fa-solid fa-stopwatch"></i>
            <span class="timer-value">${this.timeRemaining}</span>s
          </div>
          <div class="stat-badge counter">
            <i class="fa-solid fa-gamepad"></i>
            <span>${counter}</span>
          </div>
        </div>

        <h2 class="question-text">${escapeHtml(this.question)}</h2>

        <div class="answers-grid">${answerButtons}</div>

        <p class="keyboard-hint">
          <i class="fa-regular fa-keyboard"></i> Press 1-${this.allAnswers.length} to select
        </p>

        <div class="score-panel">
          <div class="score-item">
            <div class="score-item-label">Score</div>
            <div class="score-item-value">${score}</div>
          </div>
        </div>
      </div>`;

    this.addEventListeners();
    this.startTimer();
  }

  addEventListeners() {
    this.answerButtons = [...document.querySelectorAll('.answer-btn')];
    this.answerButtons.forEach((button) => {
      button.addEventListener('click', () => this.checkAnswer(button));
    });

    // Saved on the instance so removeEventListeners() can remove the same function
    this.handleKeydown = (e) => {
      if (!['1', '2', '3', '4'].includes(e.key)) return;
      // True/False questions have no button 3 or 4
      const button = this.answerButtons[e.key - 1];
      if (button) this.checkAnswer(button);
    };
    document.addEventListener('keydown', this.handleKeydown);
  }

  removeEventListeners() {
    document.removeEventListener('keydown', this.handleKeydown);
  }

  startTimer() {
    const timerBadge = this.container.querySelector('.stat-badge.timer');
    const timerValue = timerBadge.querySelector('.timer-value');

    this.timerInterval = setInterval(() => {
      this.timeRemaining--;
      timerValue.textContent = this.timeRemaining;

      if (this.timeRemaining <= WARNING_TIME) timerBadge.classList.add('warning');

      if (this.timeRemaining <= 0) {
        this.stopTimer();
        this.handleTimeUp();
      }
    }, 1000);
  }

  stopTimer() {
    clearInterval(this.timerInterval);
  }

  handleTimeUp() {
    this.answered = true;
    this.removeEventListeners();
    this.findCorrectButton().classList.add('correct');
    this.container.querySelector('.answers-grid').insertAdjacentHTML(
      'beforebegin',
      `<div class="time-up-message">
        <i class="fa-solid fa-clock"></i> TIME'S UP!
      </div>`
    );
    this.animateQuestion(EXIT_DURATION);
  }

  checkAnswer(choiceElement) {
    if (this.answered) return;
    this.answered = true;
    this.stopTimer();
    this.removeEventListeners();

    const isCorrect = this.isCorrectButton(choiceElement);
    if (isCorrect) {
      choiceElement.classList.add('correct');
      this.quiz.incrementScore();
      this.container.querySelector('.score-item-value').textContent = this.quiz.score;
    } else {
      choiceElement.classList.add('wrong');
      this.highlightCorrectAnswer();
    }
    this.playSound(isCorrect);

    this.answerButtons.forEach((button) => {
      if (button !== choiceElement && !this.isCorrectButton(button)) {
        button.classList.add('disabled');
      }
    });

    this.animateQuestion(EXIT_DURATION);
  }

  isCorrectButton(button) {
    return button.dataset.answer.toLowerCase() === this.correctAnswer.toLowerCase();
  }

  findCorrectButton() {
    return this.answerButtons.find((button) => this.isCorrectButton(button));
  }

  highlightCorrectAnswer() {
    this.findCorrectButton().classList.add('correct-reveal');
  }

  // Correct: two rising notes. Wrong: two low falling notes.
  playSound(isCorrect) {
    audioContext ??= new AudioContext();
    const notes = isCorrect ? [660, 880] : [220, 150];

    notes.forEach((frequency, i) => {
      const start = audioContext.currentTime + i * 0.15;
      const oscillator = audioContext.createOscillator();
      const gain = audioContext.createGain();

      oscillator.type = isCorrect ? 'sine' : 'sawtooth';
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(0.2, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.2);

      oscillator.connect(gain).connect(audioContext.destination);
      oscillator.start(start);
      oscillator.stop(start + 0.2);
    });
  }

  getNextQuestion() {
    if (this.quiz.nextQuestion()) {
      new Question(this.quiz, this.container, this.onQuizEnd).displayQuestion();
    } else {
      this.container.innerHTML = this.quiz.endQuiz();
      this.container
        .querySelector('.btn-restart')
        .addEventListener('click', this.onQuizEnd);
    }
  }

  animateQuestion(duration) {
    setTimeout(() => {
      this.container.querySelector('.question-card').classList.add('exit');
      setTimeout(() => this.getNextQuestion(), duration);
    }, TRANSITION_DELAY);
  }
}
