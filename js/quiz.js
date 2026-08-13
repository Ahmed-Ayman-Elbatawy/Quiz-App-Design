export default class Quiz {
    constructor(category, difficulty, numberOfQuestions, playerName) {
        this.category = category;
        this.difficulty = difficulty;
        this.numberOfQuestions = parseInt(numberOfQuestions, 10);
        this.playerName = playerName;
        this.score = 0;
        this.questions = [];
        this.currentQuestionIndex = 0;
        this.endSound = new Audio('./sounds/endgame.mp3');
    }

    async getQuestions() {
        const response = await fetch(this.buildApiUrl());
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        const data = await response.json();
        if (data.response_code === 0) {
            this.questions = data.results;
        } else {
            this.questions = [];
        }
        return this.questions;
    }

    buildApiUrl() {
        const params = new URLSearchParams({
            amount: this.numberOfQuestions,
            difficulty: this.difficulty,
            type: 'multiple',
        });
        if (this.category) {
            params.set('category', this.category);
        }
        return `https://opentdb.com/api.php?${params.toString()}`;
    }

    incrementScore() {
        this.score++;
    }

    getCurrentQuestion() {
        if (this.currentQuestionIndex < this.questions.length) {
            return this.questions[this.currentQuestionIndex];
        }
        return null;
    }

    nextQuestion() {
        this.currentQuestionIndex++;
        return this.currentQuestionIndex < this.questions.length;
    }

    isComplete() {
        return this.currentQuestionIndex >= this.questions.length;
    }

    getScorePercentage() {
        return Math.round((this.score / this.numberOfQuestions) * 100);
    }

    saveHighScore() {
        let highScores = this.getHighScores();
        const newScore = {
            name: this.playerName,
            score: this.score,
            total: this.numberOfQuestions,
            percentage: this.getScorePercentage(),
            difficulty: this.difficulty,
            date: new Date(),
        };
        highScores.push(newScore);
        highScores.sort((a, b) => b.percentage - a.percentage);
        highScores = highScores.slice(0, 10);
        localStorage.setItem('quizHighScores', JSON.stringify(highScores));
    }

    getHighScores() {
        try {
            const scores = localStorage.getItem('quizHighScores');
            return scores ? JSON.parse(scores) : [];
        } catch (error) {
            console.error('Error retrieving high scores:', error);
            return [];
        }
    }

    isHighScore() {
        const highScores = this.getHighScores();
        if (highScores.length < 10) {
            return true;
        }
        const lowestScore = highScores[highScores.length - 1];
        return this.getScorePercentage() > lowestScore.percentage;
    }

    endQuiz() {
        const percentage = this.getScorePercentage();
        const qualifiesAsHighScore = this.isHighScore();

        if (qualifiesAsHighScore) {
            this.saveHighScore();
        }

        const highScores = this.getHighScores();

        const leaderboardHTML = highScores
            .slice(0, 3)
            .map((entry, i) => {
                const rankClass = ['gold', 'silver', 'bronze'][i] || '';
                return `
          <li class="leaderboard-item ${rankClass}">
            <span class="leaderboard-rank">#${i + 1}</span>
            <span class="leaderboard-name">${entry.name}</span>
            <span class="leaderboard-score">${entry.percentage}%</span>
          </li>`;
            })
            .join('');

            this.endSound.play();

        return `
     <div class="game-card results-card">
      <h2 class="results-title">Quiz Complete!</h2>
      <p class="results-score-display">${this.score}/${this.numberOfQuestions}</p>
      <p class="results-percentage">${percentage}% Accuracy</p>

      ${
        qualifiesAsHighScore
          ? `<div class="new-record-badge">
        <i class="fa-solid fa-star"></i> New High Score!
      </div>`
          : ''
      }

      <div class="leaderboard">
        <h4 class="leaderboard-title">
          <i class="fa-solid fa-trophy"></i> Leaderboard
        </h4>
        <ul class="leaderboard-list">
          ${leaderboardHTML}
        </ul>
      </div>

      <div class="action-buttons">
        <button class="btn-restart">
          <i class="fa-solid fa-rotate-right"></i> Play Again
        </button>
      </div>
    </div>
    `;
    }
}
