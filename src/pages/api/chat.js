// src/pages/api/chat.js
export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Only POST allowed" });
  }

  try {
    const { message, model } = req.body || {};

    if (!message || typeof message !== "string") {
      return res.status(400).json({ error: "message is required" });
    }

    // Lista blanca de modelos para OpenRouter
    const ALLOWED_MODELS = [
      "openai/gpt-4o",
      "openai/gpt-4o-mini",
      "anthropic/claude-3.5-sonnet",
      "google/gemini-pro-1.5",
      "meta-llama/llama-3.1-8b-instruct:free",
      "microsoft/wizardlm-2-8x22b"
    ];

    const chosenModel = (typeof model === "string" && ALLOWED_MODELS.includes(model))
      ? model
      : "openai/gpt-4o";

    // Log mínimo para debug
    console.log("Chat API [OpenRouter] - model:", chosenModel, "key-prefix:", (process.env.OPENROUTER_API_KEY||"").slice(0,4));

    const headers = {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${process.env.OPENROUTER_API_KEY}`,
    };

    
    // Headers adicionales para OpenRouter (opcionales pero recomendados)
    headers["HTTP-Referer"] = "https://jarc-ai.vercel.app";
    headers["X-Title"] = "JARC AI";

    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers,
      body: JSON.stringify({
        model: chosenModel,
        messages: [
          { role: "system", content: "Experto asesor en servicio al cliente. Responde en el idioma que te escriben de forma clara y directa" },
          { role: "user", content: message },
        ],
        temperature: 0.7,
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      console.error("OpenRouter API error:", response.status, errText);
      return res.status(500).json({ error: "OpenRouter API failed", details: errText });
    }

    const data = await response.json();
    const reply = data?.choices?.[0]?.message?.content || "Sin respuesta de IA";
    return res.status(200).json({ reply });
  } catch (err) {
    console.error("Server error:", err);
    return res.status(500).json({ error: "Error interno" });
  }
}
