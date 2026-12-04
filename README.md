# DAZSMA School Inquiry Chatbot

A student-built prototype of a conversational interface for common school inquiries at Don Antonio de Zuzuarregui, Sr. Memorial Academy (DAZSMA).

> **Prototype, not an official school service.** This project does not claim school authorization or endorsement. School information may be incomplete or out of date; confirm important details with the school.

## Features

- Responsive chat interface with suggested questions.
- Vercel serverless API endpoint that sends questions to Groq.
- Provider key and system prompt stay on the server, not in browser JavaScript.
- Server-side school reference information covers history, mission, programs, events, enrollment, listed fees/discounts, and facilities.
- Markdown responses are sanitized before display.
- User-submitted text is rendered as text, not HTML.

## Stack

- HTML, Tailwind CSS Play CDN, and browser JavaScript
- Vercel Node.js Functions
- Groq Chat Completions API (`openai/gpt-oss-20b`)
- Marked and DOMPurify for safe Markdown rendering

The UI uses third-party CDNs for Tailwind, Marked, DOMPurify, and fonts, so an internet connection is needed for the complete interface.

## Project files

```text
DAZSMA_chatbot-main/
|-- api/
|   `-- chat.js          # Server-side Groq request
|-- images/
|   |-- BackgroundMainPage.png
|   `-- chatpfp.jpg
|-- tests/
|   `-- api-chat.test.js  # API handler tests with mocked provider responses
|-- .env.example         # Placeholder only; no real key
|-- .gitignore
|-- chatbot.js           # Browser interactions; calls /api/chat
|-- index.html
`-- README.md
```

## Run locally

The chat API does not run with VS Code Live Server or Python's static server. Use Vercel's local development server so `/api/chat` is available:

1. Install Node.js and the Vercel CLI:

   ```bash
   npm install --global vercel
   ```

2. From the project root, link the folder to your Vercel project and pull its Development environment variables into the ignored local file:

   ```bash
   vercel link
   vercel env pull .env.local
   ```

   Make sure `GROQ_API_KEY` is configured for the Development environment in Vercel. Never commit `.env.local`.

3. Start the local app:

   ```bash
   vercel dev
   ```

Open the local URL printed by Vercel.

Run the API handler tests with Node.js:

```bash
node --test
```

## Deploy with GitHub and Vercel

1. Create a GitHub repository containing only this chatbot project. Do not upload the parent portfolio folder, résumé, or unrelated project files.
2. Import that repository into Vercel and set the project root to the folder containing `index.html` and `api/`.
3. In **Vercel Project Settings → Environment Variables**, add `GROQ_API_KEY` for Preview and Production. Enter the key directly in Vercel; do not put it in GitHub or browser code.
4. Deploy or redeploy after setting the variable. The browser sends same-origin requests to `/api/chat`; Vercel runs `api/chat.js`.
5. Test the deployed Preview URL by sending a short question and checking that the `/api/chat` request succeeds in the browser's Network panel.

## Security before publishing

- Revoke any Groq key previously placed in browser code. Treat it as compromised.
- Keep the replacement only in Vercel environment variables (and an ignored `.env.local` for local development).
- If pushing existing Git history, remove the old credential from that history before publishing. A fresh repository made from the cleaned project files avoids carrying unrelated history.
- The included facts are prototype data, not an authoritative or maintained school source. Verify them and remove any unrelated personal details before public use.
- This endpoint does not include persistent rate limiting. Add abuse controls before sharing it widely to reduce the risk of unexpected API usage.

## Limitations

- Model responses can be inaccurate or outdated. Users should verify admissions, tuition, and policy information directly with the school.
- The principal detail is specifically labeled for S.Y. 2025-2026; listed dates, fees, discounts, vouchers, and requirements should be confirmed with the school.
- No school authorization or endorsement is implied.
- The serverless function requires `GROQ_API_KEY` to be configured in Vercel; without it, the chat API returns a configuration error.