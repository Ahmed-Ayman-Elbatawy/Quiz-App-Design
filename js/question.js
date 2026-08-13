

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
    this.difficulty = this.questionData.difficulty;

    this.wrongAnswers = this.questionData.incorrect_answers.map((answer) =>
      this.decodeHtml(answer)
    );

    this.allAnswers = this.shuffleAnswers();

    this.answered = false;
    this.timerInterval = null;
    this.timeRemaining = 30;

    this._boundKeyHandler = this._handleKeyPress.bind(this);
    this.correctSound = new Audio('./sounds/correct.mp3');
    this.wrongSound = new Audio('./sounds/wrong.mp3');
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
    const questionHTML = `
      <div class="game-card question-card">

      <div class="xp-bar-container">
        <div class="xp-bar-header">
          <span class="xp-label"><i class="fa-solid fa-bolt"></i> Progress</span>
          <span class="xp-value">Question ${this.index + 1}/${this.quiz.numberOfQuestions}</span>
        </div>
        <div class="xp-bar">
          <div class="xp-bar-fill" style="width: ${this.getProgress()}%"></div>
        </div>
      </div>

      <div class="stats-row">
        <div class="stat-badge category">
          <i class="fa-solid fa-bookmark"></i>
          <span>${this.category}</span>
        </div>
        <div class="stat-badge difficulty ${this.difficulty}">
          <i class="fa-solid fa-face-smile"></i>
          <span>${this.difficulty}</span>
        </div>
        <div class="stat-badge timer">
          <i class="fa-solid fa-stopwatch"></i>
          <span class="timer-value">${this.timeRemaining}</span>s
        </div>
        <div class="stat-badge counter">
          <i class="fa-solid fa-gamepad"></i>
          <span>${this.index + 1}/${this.quiz.numberOfQuestions}</span>
        </div>
      </div>

      <h2 class="question-text">${this.question}</h2>

      <div class="answers-grid">
        ${this.allAnswers
          .map(
            (answer, i) => `
        <button class="answer-btn" data-answer="${answer}">
          <span class="answer-key">${i + 1}</span>
          <span class="answer-text">${answer}</span>
        </button>`
          )
          .join('')}
      </div>

      <p class="keyboard-hint">
        <i class="fa-regular fa-keyboard"></i> Press 1-4 to select
      </p>

      <div class="score-panel">
        <div class="score-item">
          <div class="score-item-label">Score</div>
          <div class="score-item-value">${this.quiz.score}</div>
        </div>
      </div>
    </div>`;

    this.container.innerHTML = questionHTML;
    this.addEventListeners();
    this.startTimer();
  }

  addEventListeners() {
    const answerButtons = this.container.querySelectorAll('.answer-btn');
    answerButtons.forEach((button) => {
      button.addEventListener('click', () => this.checkAnswer(button));
    });

    document.addEventListener('keydown', this._boundKeyHandler);
  }

  _handleKeyPress(e) {
    const validKeys = ['1', '2', '3', '4'];
    if (!validKeys.includes(e.key)) return;
    if (this.answered) return;

    const index = parseInt(e.key, 10) - 1;
    const buttons = this.container.querySelectorAll('.answer-btn');
    if (buttons[index]) {
      this.checkAnswer(buttons[index]);
    }
  }

  removeEventListeners() {
    document.removeEventListener('keydown', this._boundKeyHandler);
  }

  startTimer() {
    const timerValueEl = this.container.querySelector('.timer-value');
    const timerBadgeEl = this.container.querySelector('.stat-badge.timer');

    this.timerInterval = setInterval(() => {
      this.timeRemaining--;

      if (timerValueEl) timerValueEl.textContent = this.timeRemaining;

      if (this.timeRemaining <= 10 && timerBadgeEl) {
        timerBadgeEl.classList.add('warning');
      }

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
    this.highlightCorrectAnswer();

    const timeUpMessage = document.createElement('div');
    timeUpMessage.className = 'time-up-message';
    timeUpMessage.innerHTML = `<i class="fa-solid fa-clock"></i> TIME'S UP!`;
    const card = this.container.querySelector('.question-card');
    if (card) card.appendChild(timeUpMessage);

    this.container.querySelectorAll('.answer-btn').forEach((btn) => {
      btn.classList.add('disabled');
    });

    this.animateQuestion();
    this.playSound(this.wrongSound)
  }

  checkAnswer(choiceElement) {
    if (this.answered) return;

    this.answered = true;
    this.stopTimer();
    this.removeEventListeners();

    const selectedAnswer = choiceElement.dataset.answer;
    const isCorrect =
      selectedAnswer.toLowerCase() === this.correctAnswer.toLowerCase();

    if (isCorrect) {
      choiceElement.classList.add('correct');
      this.quiz.incrementScore();
      this.playSound(this.correctSound)
    } else {
      choiceElement.classList.add('wrong');
      this.highlightCorrectAnswer();
      this.playSound(this.wrongSound)

    }

    this.container.querySelectorAll('.answer-btn').forEach((btn) => {
      if (btn !== choiceElement) {
        btn.classList.add('disabled');
      }
    });

    this.animateQuestion();
  }

  highlightCorrectAnswer() {
    const buttons = this.container.querySelectorAll('.answer-btn');
    buttons.forEach((btn) => {
      if (btn.dataset.answer.toLowerCase() === this.correctAnswer.toLowerCase()) {
        btn.classList.add('correct-reveal');
      }
    });
  }

  getNextQuestion() {
    const hasNext = this.quiz.nextQuestion();

    if (hasNext) {
      const nextQuestion = new Question(this.quiz, this.container, this.onQuizEnd);
      nextQuestion.displayQuestion();
    } else {
      const results = this.quiz.endQuiz();
      this.container.innerHTML = results;

      const playAgainBtn = this.container.querySelector('.btn-restart');
      if (playAgainBtn) {
        playAgainBtn.addEventListener('click', () => this.onQuizEnd());
      }
    }
  }

  animateQuestion(duration = 300) {
    setTimeout(() => {
      const card = this.container.querySelector('.question-card');
      if (card) card.classList.add('exit');

      setTimeout(() => {
        this.getNextQuestion();
      }, duration);
    }, 1500);
  }

playSound(audioElement) {
  audioElement.currentTime = 0;
  audioElement.play().catch(() => {});
}

}
