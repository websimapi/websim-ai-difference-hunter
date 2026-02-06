import { playSound } from './utils.js';
import confetti from 'canvas-confetti';

export class GameController {
    constructor() {
        this.state = 'idle'; // idle, setup, playing, won
        this.differences = []; // Array of {x: %, y: %}
        this.found = []; // Array of indices found
        
        // DOM Elements
        this.els = {
            phaseLabel: document.getElementById('current-phase'),
            setupPanel: document.getElementById('setup-panel'),
            gameArea: document.getElementById('game-area'),
            imgLeft: document.getElementById('img-left'),
            imgRight: document.getElementById('img-right'),
            layerLeft: document.getElementById('layer-left'),
            layerRight: document.getElementById('layer-right'),
            counter: document.getElementById('counter'),
            instruction: document.getElementById('instruction-text'),
            confirmBtn: document.getElementById('confirm-setup-btn'),
            giveUpBtn: document.getElementById('give-up-btn'),
            wrappers: document.querySelectorAll('.image-wrapper')
        };

        this.bindEvents();
    }

    bindEvents() {
        // Handle clicks on the images
        this.els.wrappers.forEach(wrapper => {
            wrapper.addEventListener('click', (e) => this.handleImageClick(e, wrapper));
        });

        this.els.confirmBtn.addEventListener('click', () => this.startGame());
        this.els.giveUpBtn.addEventListener('click', () => this.revealAll());
    }

    reset() {
        this.state = 'idle';
        this.differences = [];
        this.found = [];
        this.els.layerLeft.innerHTML = '';
        this.els.layerRight.innerHTML = '';
        this.els.gameArea.classList.add('hidden');
        this.els.setupPanel.classList.remove('hidden');
        this.els.phaseLabel.textContent = "Setup";
        this.els.confirmBtn.classList.add('hidden');
        this.els.giveUpBtn.classList.add('hidden');
    }

    initSetup(images) {
        this.state = 'setup';
        this.els.setupPanel.classList.add('hidden');
        this.els.gameArea.classList.remove('hidden');
        
        this.els.imgLeft.src = images.original;
        this.els.imgRight.src = images.altered;
        
        this.els.instruction.textContent = "Host Mode: Tap the differences to mark them.";
        
        // Optional: Log hints for the host
        if (images.changes && images.changes.length > 0) {
            console.log("AI Hint - Changes made:", images.changes);
            this.els.instruction.textContent = "Host Mode: Tap differences (Check console for AI hints!)";
        }

        this.els.phaseLabel.textContent = "Creation";
        
        this.updateCounter();
        playSound('magic');
    }

    handleImageClick(e, wrapper) {
        // Get coordinates relative to the image wrapper
        const rect = wrapper.getBoundingClientRect();
        const x = (e.clientX - rect.left) / rect.width;
        const y = (e.clientY - rect.top) / rect.height;

        if (this.state === 'setup') {
            this.addDifference(x, y);
        } else if (this.state === 'playing') {
            this.checkClick(x, y);
        }
    }

    addDifference(x, y) {
        this.differences.push({ x, y });
        
        // Visually mark both sides
        this.createMarker(x, y, this.els.layerLeft, 'setup-mode');
        this.createMarker(x, y, this.els.layerRight, 'setup-mode');

        playSound('correct');
        this.updateCounter();

        // Enable start button if at least one difference is set
        if (this.differences.length > 0) {
            this.els.instruction.textContent = "Mark all differences, then Start Game.";
            this.els.confirmBtn.classList.remove('hidden');
        }
    }

    startGame() {
        this.state = 'playing';
        this.els.phaseLabel.textContent = "Playing";
        this.els.instruction.textContent = `Find the ${this.differences.length} differences!`;
        
        // Hide setup markers
        this.els.layerLeft.innerHTML = '';
        this.els.layerRight.innerHTML = '';
        this.els.confirmBtn.classList.add('hidden');
        this.els.giveUpBtn.classList.remove('hidden');
        
        this.updateCounter();
        playSound('magic'); // Visual cue that game started
    }

    checkClick(x, y) {
        // Check distance to all defined differences
        // We use a tolerance radius (e.g., 5% of width)
        const tolerance = 0.05; 
        
        let foundIndex = -1;

        // Find if we clicked near a difference
        for (let i = 0; i < this.differences.length; i++) {
            if (this.found.includes(i)) continue; // Already found

            const diff = this.differences[i];
            const dx = Math.abs(x - diff.x);
            const dy = Math.abs(y - diff.y); // Note: Aspect ratio might skew circle to oval, but fine for simple logic
            
            // Simple distance check (squared to avoid sqrt)
            const distSq = (dx*dx) + (dy*dy);
            
            if (distSq < (tolerance * tolerance)) {
                foundIndex = i;
                break;
            }
        }

        if (foundIndex !== -1) {
            // Found one!
            this.found.push(foundIndex);
            const diff = this.differences[foundIndex];
            
            // Show markers permanently
            this.createMarker(diff.x, diff.y, this.els.layerLeft, '');
            this.createMarker(diff.x, diff.y, this.els.layerRight, '');
            
            playSound('correct');
            this.updateCounter();
            this.checkWin();
        } else {
            // Missed
            playSound('wrong');
            // Optional: Shake effect or visual feedback for miss
        }
    }

    createMarker(x, y, container, extraClass) {
        const marker = document.createElement('div');
        marker.className = `marker ${extraClass}`;
        marker.style.left = `${x * 100}%`;
        marker.style.top = `${y * 100}%`;
        container.appendChild(marker);
    }

    updateCounter() {
        if (this.state === 'setup') {
            this.els.counter.textContent = `${this.differences.length} Set`;
        } else {
            this.els.counter.textContent = `${this.found.length} / ${this.differences.length} Found`;
        }
    }

    checkWin() {
        if (this.found.length > 0 && this.found.length === this.differences.length) {
            this.state = 'won';
            this.els.instruction.textContent = "YOU WON!";
            this.els.giveUpBtn.classList.add('hidden');
            playSound('win');
            confetti({
                particleCount: 150,
                spread: 70,
                origin: { y: 0.6 }
            });
        }
    }

    revealAll() {
        this.state = 'won'; // End game state effectively
        this.els.instruction.textContent = "Revealed!";
        this.els.giveUpBtn.classList.add('hidden');
        
        this.differences.forEach((diff, index) => {
            if (!this.found.includes(index)) {
                this.createMarker(diff.x, diff.y, this.els.layerLeft, 'setup-mode'); // Use setup color for revealed ones
                this.createMarker(diff.x, diff.y, this.els.layerRight, 'setup-mode');
            }
        });
    }
}