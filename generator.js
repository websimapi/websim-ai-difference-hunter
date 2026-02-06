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
    Analyze this image. 
    I need to create a "Find the Differences" level from it.
    
    Identify 6-8 distinct objects or details in this scene.
    Then, write a NEW full image prompt that describes this scene EXACTLY as it is, BUT with specific changes to those identified objects.
    
    The changes should be a mix of:
    - REMOVE an object (e.g. "without the red trash can")
    - CHANGE COLOR (e.g. "the blue car is now red")
    - REPLACE (e.g. "a dog instead of a cat")
    
    The new prompt must be very descriptive to keep the rest of the image identical.
    
    Respond strictly with JSON:
    {
        "modified_prompt": "The full descriptive prompt with changes",
        "changes_list": ["String list of what changed"]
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
        modifiedPrompt = result.modified_prompt + `, ${stylePrompt}`; // Append style back to be safe
        changes = result.changes_list;
        console.log("AI Planned Changes:", changes);
    } catch (e) {
        console.error("Vision analysis failed, falling back to simple variation", e);
    }

    // 4. Generate Altered Image
    if (onStatusUpdate) onStatusUpdate("Applying magic changes...");
    
    // We use the SAME seed to align the global structure (noise).
    // We use img2img (strength ~0.25) to enforce the prompt changes while keeping pixels similar.
    const strength = 0.25; 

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