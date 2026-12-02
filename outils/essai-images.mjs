// Generates a few food pictures to compare with public/food.js.
// The key is read from the environment and never written anywhere.
import { mkdir, writeFile } from "node:fs/promises";

const key = process.env.GEMINI_API_KEY;
if (!key) {
  console.error("Définis d'abord GEMINI_API_KEY.");
  process.exit(1);
}
const model = process.env.GEMINI_IMAGE_MODEL || "gemini-2.5-flash-image";
const dishes = {
  huitres: "three fresh oysters on the half shell with a lemon wedge",
  escargots: "three garlic and parsley butter escargots in their shells",
  chapon: "a whole golden roast capon",
  champagne: "a champagne bottle and one filled flute",
};
await mkdir("essais", { recursive: true });
for (const [id, dish] of Object.entries(dishes)) {
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              {
                text: `App icon illustration of ${dish}. Soft gouache style, warm cosy colours, gentle light from the left, simple readable shapes, centred, filling the frame, plain pure white background, no text, no border, no shadow on the ground.`,
              },
            ],
          },
        ],
        generationConfig: { responseModalities: ["IMAGE"] },
      }),
    },
  );
  const result = await response.json();
  const image = result.candidates?.[0]?.content?.parts?.find((part) => part.inlineData)?.inlineData;
  if (!image) {
    console.error(id, response.status, result.error?.message || "pas d'image reçue");
    continue;
  }
  await writeFile(`essais/${id}.png`, Buffer.from(image.data, "base64"));
  console.log("essais/" + id + ".png");
}
