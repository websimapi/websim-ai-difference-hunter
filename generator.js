import { urlToDataUrl } from './utils.js';

export async function generateGameImages(category, difficulty) {
    // 1. Define Prompts based on difficulty
    let basePrompt = "";
    let diffPrompt = "";
    
    if (difficulty === 'easy') {
        basePrompt = `A colorful, cartoon-style illustration of ${category}. Clean lines, distinct shapes, bright lighting, game asset style.`;
        diffPrompt = `Modify this image with 7 obvious changes. Change colors of large objects, remove distinct items, or add new simple objects. Keep the exact same composition and perspective.`;
    } else {
        basePrompt = `A highly detailed, photorealistic or intricate digital art scene of ${category}. Complex textures, clutter, 'I spy' book style.`;
        diffPrompt = `Modify this image with 7 very subtle changes. Remove small details, slightly shift hues of textures, blend small items into background. Keep the exact same composition and perspective.`;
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
    const alteredImageResult = await websim.imageGen({
        prompt: diffPrompt,
        image_inputs: [
            { url: base64Image }
        ],
        strength: 0.75 // High enough to change things, low enough to keep structure
        // Note: WebSim's implementation of img2img strength might vary, 
        // but generally we want the model to adhere to the source image structure strongly.
    });

    if (!alteredImageResult || !alteredImageResult.url) {
        throw new Error("Failed to generate altered image");
    }

    return {
        original: baseImageResult.url,
        altered: alteredImageResult.url
    };
}