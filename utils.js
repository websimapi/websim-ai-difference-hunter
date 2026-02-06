// Utility to handle base64 conversion for AI inputs
export async function urlToDataUrl(url) {
    try {
        const response = await fetch(url);
        const blob = await response.blob();
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(reader.result);
            reader.onerror = reject;
            reader.readAsDataURL(blob);
        });
    } catch (e) {
        console.error("Error converting image:", e);
        return null;
    }
}

// Audio Manager
const sounds = {
    correct: new Audio('sfx_correct.mp3'),
    wrong: new Audio('sfx_wrong.mp3'),
    win: new Audio('sfx_win.mp3'),
    magic: new Audio('sfx_magic.mp3')
};

export function playSound(name) {
    if (sounds[name]) {
        sounds[name].currentTime = 0;
        sounds[name].play().catch(e => console.log("Audio play prevented:", e));
    }
}