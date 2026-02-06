import { urlToDataUrl } from './utils.js';

export async function generateGameImages(category, difficulty, onStatusUpdate) {
    const seed = Math.floor(Math.random() * 9999999);
    
    if (onStatusUpdate) onStatusUpdate(`Creating a unique ${category} world...`);

    // 1. Define Style
    const stylePrompt = difficulty === 'easy' 
        ? "colorful, cartoon-style illustration, clean lines, distinct shapes, game asset style"
        : "highly detailed, photorealistic, intricate textures, realistic lighting, 'I spy' book style";
    
    const basePrompt = `A ${stylePrompt} of ${category}.`;

    // 2. Generate Base Image
    console.log("Generating Base Image with seed:", seed);
    const baseImageResult = await websim.imageGen({
        prompt: basePrompt,
        aspect_ratio: "3:2",
        seed: seed
    });

    if (!baseImageResult || !baseImageResult.url) {
        throw new Error("Failed to generate base image");
    }

    // 3. Vision Analysis
    if (onStatusUpdate) onStatusUpdate("Analyzing scene to hide secrets...");
    const base64Image = await urlToDataUrl(baseImageResult.url);
    if (!base64Image) throw new Error("Failed to process base image");

    const analysisPrompt = `
    Analyze this image for a "Find the Differences" game.
    Identify ONE distinct object that can be modified with MINIMAL structural impact.
    
    I want to perform ONE single subtle change.
    PRIORITIZE Color Changes or Simple Removals.
    
    Examples:
    - "red car" -> "blue car"
    - "wearing a hat" -> "no hat"
    
    Respond strictly with JSON:
    {
        "change_description": "Short description of the change",
        "modified_prompt_part": "A short phrase describing the NEW state of the object (e.g., 'blue car', 'missing hat')"
    }
    `;

    let modifiedPrompt = basePrompt;
    let changes = [];

    try {
        const completion = await websim.chat.completions.create({
            messages: [
                {
                    role: "user",
                    content: [
                        { type: "text", text: analysisPrompt },
                        { type: "image_url", image_url: { url: base64Image } }
                    ]
                }
            ],
            json: true
        });
        
        const result = JSON.parse(completion.content);
        // Put the change AT THE START to ensure the model pays attention to it even with low strength
        modifiedPrompt = `${result.modified_prompt_part}, ${basePrompt}. Maintain exact details of original image.`;
        changes = [result.change_description];
        console.log("AI Planned Change:", changes);
    } catch (e) {
        console.error("Vision analysis failed, falling back to simple variation", e);
    }

    // 4. Generate Altered Image
    if (onStatusUpdate) onStatusUpdate("Applying magic change...");
    
    // We use the SAME seed to align the global structure.
    // We lower strength to 0.2 (from 0.3) to keep the background identical.
    // By placing the change at the start of the prompt, we ensure it still happens.
    const strength = 0.2; 

    const alteredImageResult = await websim.imageGen({
        prompt: modifiedPrompt,
        image_inputs: [
            { url: base64Image }
        ],
        seed: seed, // Vital for consistency
        strength: strength
    });

    if (!alteredImageResult || !alteredImageResult.url) {
        throw new Error("Failed to generate altered image");
    }

    return {
        original: baseImageResult.url,
        altered: alteredImageResult.url,
        changes: changes
    };
}