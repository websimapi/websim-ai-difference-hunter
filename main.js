import { generateGameImages } from './generator.js';
import { GameController } from './game.js';

const game = new GameController();

// UI References
const generateBtn = document.getElementById('generate-btn');
const resetBtn = document.getElementById('reset-btn');
const loadingOverlay = document.getElementById('loading-overlay');
const loadingText = document.getElementById('loading-text');
const promptInput = document.getElementById('prompt-input');
const diffBtns = document.querySelectorAll('.diff-btn');

let currentDifficulty = 'easy';

// Difficulty Toggles
diffBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        diffBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        currentDifficulty = btn.dataset.diff;
    });
});

// Generate Handler
generateBtn.addEventListener('click', async () => {
    const category = promptInput.value.trim() || "Cyberpunk City";
    
    // UI Loading State
    loadingOverlay.classList.remove('hidden');
    loadingText.textContent = `Starting generation engine...`;
    
    try {
        const images = await generateGameImages(category, currentDifficulty, (status) => {
            loadingText.textContent = status;
        });
        
        loadingOverlay.classList.add('hidden');
        game.initSetup(images);
        
    } catch (error) {
        console.error(error);
        loadingText.textContent = "Something went wrong. The magic fizzled. Try again!";
        setTimeout(() => {
            loadingOverlay.classList.add('hidden');
        }, 3000);
    }
});

// Reset Handler
resetBtn.addEventListener('click', () => {
    game.reset();
});