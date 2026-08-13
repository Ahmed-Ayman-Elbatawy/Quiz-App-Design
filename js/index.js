import Quiz from './quiz.js';
import Question from './question.js';

let quizOptionsForm = document.getElementById('quizOptions');
let playerNameInput = document.getElementById('playerName');
let categoryInput = document.getElementById('categoryMenu');
let difficultyOptions = document.getElementById('difficultyOptions');
let questionsNumber = document.getElementById('questionsNumber');
let startQuizBtn = document.getElementById('startQuiz');
let questionsContainer = document.querySelector('.questions-container');

let currentQuiz = null;

function showLoading() {
    questionsContainer.innerHTML = `
        <div class="loading-overlay">
        <div class="loading-spinner"></div>
        <p class="loading-text">Loading Questions...</p>
        </div>
        `;
}

function hideLoading() {
    questionsContainer.innerHTML = '';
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
        </div>
`;
    let retryBtn = questionsContainer.querySelector('.retry-btn');
    retryBtn.addEventListener('click', resetToStart);
}

function validateForm() {
    let isValid = true;
    let error = null;
    if (!questionsNumber.value) {
        isValid = false;
        error = 'Please enter the number of questions.';
    } else if (questionsNumber.value < 1) {
        isValid = false;
        error = 'Minimum 1 question required.';
    } else if (questionsNumber.value > 50) {
        isValid = false;
        error = 'Maximum 50 questions allowed.';
    }

    return { isValid, error };
}

function showFormError(message) {
    let formError = document.createElement('div');
    formError.className = 'form-error';
    formError.innerHTML = `
        <i class="fa-solid fa-circle-exclamation"></i> ${message}
    `;
    startQuizBtn.parentNode.insertBefore(formError, startQuizBtn);
    setTimeout(() => {
        formError.remove();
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

    let playerName = playerNameInput.value || 'Player';
    let category = categoryInput.value;
    let difficulty = difficultyOptions.value;
    let numberOfQuestions = questionsNumber.value;

    currentQuiz = new Quiz(category, difficulty, numberOfQuestions, playerName);
    quizOptionsForm.classList.add('hidden');
    showLoading();

    try {
        const questions = await currentQuiz.getQuestions();
        hideLoading();

        if (questions.length > 0) {
            const firstQuestion = new Question(currentQuiz, questionsContainer, resetToStart);
            firstQuestion.displayQuestion();
        } else {
            showError('No questions found. Please try again.');
        }
    } catch (err) {
        console.error('Error fetching questions:', err);
        hideLoading();
        showError('Failed to fetch questions. Please try again.');
    }
}

startQuizBtn.addEventListener('click', startQuiz);
questionsNumber.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
        startQuiz();
    }
});
