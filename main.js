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
    loadingText.textContent = `Dreaming up a ${currentDifficulty} ${category} scene and spotting differences...`;
    
    try {
        const images = await generateGameImages(category, currentDifficulty);
        
        loadingOverlay.classList.add('hidden');
        game.initSetup(images);
        
    } catch (error) {
        console.error(error);
        loadingText.textContent = "Something went wrong. Trying again might work!";
        setTimeout(() => {
            loadingOverlay.classList.add('hidden');
        }, 2000);
    }
});

// Reset Handler
resetBtn.addEventListener('click', () => {
    game.reset();
});