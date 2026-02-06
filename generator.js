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
    Identify ONE distinct, prominent object in this scene that can be easily modified without affecting the rest of the image.
    
    I want to perform ONE single change:
    - Change Color (e.g., "red car" -> "blue car")
    - OR Remove Object (e.g., "remove the hat")
    - OR Replace Object (e.g., "cat" -> "dog")
    
    Keep the change simple.
    
    Respond strictly with JSON:
    {
        "change_description": "Short description of the change",
        "modified_prompt_suffix": "A short phrase to append to the prompt to enforce this change (e.g., 'blue car', 'empty table', 'dog instead of cat')"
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
        // We append the modification to the original base prompt to maintain maximum consistency
        modifiedPrompt = `${basePrompt}, ${result.modified_prompt_suffix}`;
        changes = [result.change_description];
        console.log("AI Planned Change:", changes);
    } catch (e) {
        console.error("Vision analysis failed, falling back to simple variation", e);
    }

    // 4. Generate Altered Image
    if (onStatusUpdate) onStatusUpdate("Applying magic change...");
    
    // We use the SAME seed to align the global structure.
    // We use img2img with moderate strength to ensure the specific change happens, 
    // relying on the identical prompt prefix + seed to keep the rest similar.
    const strength = 0.3; 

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