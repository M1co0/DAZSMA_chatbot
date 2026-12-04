const SYSTEM_PROMPT = `You are a student-built information assistant prototype about DAZSMA, not an official school representative.

Answer only DAZSMA-related questions. Politely redirect unrelated questions. Use only the information below. Do not invent prices, discounts, dates, staff details, or school policies. Information may be outdated, so tell users to confirm important details with the school.

Prototype reference information:
- The school is in Inarawan, Antipolo City, Rizal, Philippines.
- It offers preschool, elementary, junior high school, and senior high school.
- The listed senior high school strands are STEM, ABM, HUMSS, and TVL (Home Economics).

If you do not have confirmed information, say: "I don't have confirmed information. Please contact the school through its official Facebook page: https://www.facebook.com/DAZSMA1978Official/."

Keep answers concise, friendly, and in English.`;

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed." });
  }

  const message =
    typeof req.body?.message === "string" ? req.body.message.trim() : "";

  if (!message || message.length > 2000) {
    return res.status(400).json({
      error: "Please enter a message of 1–2000 characters."
    });
  }

  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    return res.status(500).json({
      error: "The chat service is not configured."
    });
  }

  try {
    const upstream = await fetch(
      "https://api.groq.com/openai/v1/chat/completions",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: "openai/gpt-oss-20b",
          messages: [
            { role: "system", content: SYSTEM_PROMPT },
            { role: "user", content: message }
          ]
        }),
        signal: AbortSignal.timeout(25000)
      }
    );

    const result = await upstream.json().catch(() => null);

    if (!upstream.ok) {
      console.error("Groq API returned status:", upstream.status);
      return res.status(upstream.status === 429 ? 503 : 502).json({
        error:
          upstream.status === 429
            ? "The assistant is busy. Please try again shortly."
            : upstream.status === 401 || upstream.status === 403
              ? "The AI provider rejected its credentials. Check GROQ_API_KEY in Vercel."
              : upstream.status === 400 || upstream.status === 404
                ? "The AI model or request is unavailable. Check the server configuration."
            : "The assistant could not respond. Please try again."
      });
    }

    const reply = result?.choices?.[0]?.message?.content;
    if (typeof reply !== "string" || !reply.trim()) {
      return res.status(502).json({
        error: "The assistant returned an empty response."
      });
    }

    return res.status(200).json({ reply: reply.trim() });
  } catch (error) {
    console.error("Chat request failed:", error?.name || "UnknownError");
    return res.status(502).json({
      error: "Unable to reach the assistant. Please try again."
    });
  }
};
