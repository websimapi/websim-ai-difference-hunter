import { urlToDataUrl } from './utils.js';

export async function generateGameImages(category, difficulty) {
    // 1. Define Prompts based on difficulty
    let basePrompt = "";
    // We use the same prompt for the second pass to ensure style consistency, 
    // relying on img2img strength (denoising) to introduce variations.
    
    if (difficulty === 'easy') {
        basePrompt = `A colorful, cartoon-style illustration of ${category}. Clean lines, distinct shapes, bright lighting, game asset style.`;
    } else {
        basePrompt = `A highly detailed, photorealistic or intricate digital art scene of ${category}. Complex textures, clutter, 'I spy' book style.`;
    }

    // 2. Generate Base Image
    console.log("Generating Base Image...");
    const baseImageResult = await websim.imageGen({
        prompt: basePrompt,
        aspect_ratio: "3:2" // Good balance for split screen
    });

    if (!baseImageResult || !baseImageResult.url) {
        throw new Error("Failed to generate base image");
    }

    // 3. Prepare Base Image for Input
    // We need to wait a moment or ensure the URL is accessible
    const base64Image = await urlToDataUrl(baseImageResult.url);

    // 4. Generate Altered Image
    console.log("Generating Altered Image...");
    
    // Lower strength = closer to original. 
    // 0.2 - 0.35 allows for small object hallucinations/changes without breaking composition.
    // Easy: slightly higher variance for more obvious changes.
    // Hard: lower variance for subtle texture shifts.
    const variationStrength = difficulty === 'easy' ? 0.35 : 0.2; 

    const alteredImageResult = await websim.imageGen({
        prompt: basePrompt, // Reuse base prompt to maintain style/content
        image_inputs: [
            { url: base64Image }
        ],
        strength: variationStrength
    });

    if (!alteredImageResult || !alteredImageResult.url) {
        throw new Error("Failed to generate altered image");
    }

    return {
        original: baseImageResult.url,
        altered: alteredImageResult.url
    };
}