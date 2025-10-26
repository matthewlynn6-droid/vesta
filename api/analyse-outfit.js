import OpenAI from "openai";
import fetch from "node-fetch";

export default async function handler(req, res) {
  try {
    const { imageUrl } = await req.json();

    // 1️⃣ Remove background
    const bgResp = await fetch("https://api.remove.bg/v1.0/removebg", {
      method: "POST",
      headers: { "X-Api-Key": process.env.REMOVEBG_KEY },
      body: JSON.stringify({ image_url: imageUrl, size: "auto" })
    });

    const cleanedImage = await bgResp.arrayBuffer();
    const base64 = Buffer.from(cleanedImage).toString("base64");

    // 2️⃣ Analyse with GPT-4o
    const client = new OpenAI({ apiKey: process.env.OPENAI_KEY });
    const ai = await client.responses.create({
      model: "gpt-4o-mini",
      input: [
        {
          role: "user",
          content: [
            { type: "input_text", text: "Describe this outfit in structured JSON with name, description, colors, season, mood, occasion, and items list." },
            { type: "input_image", image_url: imageUrl }
          ]
        }
      ]
    });

    res.status(200).json({
      backgroundRemoved: `data:image/png;base64,${base64}`,
      analysis: JSON.parse(ai.output_text)
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Analysis failed." });
  }
}
