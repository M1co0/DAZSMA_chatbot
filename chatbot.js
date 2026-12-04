const input = document.getElementById("user-input");
const messages = document.getElementById("chat-messages");
const scrollContainer = document.getElementById("chat-scroll-container");
let requestPending = false;

function appendMessage(role, text) {
  const isUser = role === "user";
  const row = document.createElement("div");
  row.className = isUser
    ? "flex gap-3 md:gap-4 justify-end"
    : "flex gap-3 md:gap-4";

  if (!isUser) {
    const avatar = document.createElement("img");
    avatar.src = "images/chatpfp.jpg";
    avatar.alt = "Assistant";
    avatar.className =
      "w-6 h-6 md:w-8 md:h-8 rounded-full object-cover shrink-0";
    row.appendChild(avatar);
  }

  const bubble = document.createElement("div");
  bubble.className = isUser
    ? "bg-primary text-white p-5 md:p-6 rounded-2xl md:rounded-3xl rounded-tr-none text-[14px] md:text-[16px] leading-relaxed max-w-[85%] md:max-w-2xl break-words"
    : "bg-white text-on-surface p-5 md:p-6 rounded-2xl md:rounded-3xl rounded-tl-none shadow-md text-[14px] md:text-[16px] leading-relaxed max-w-2xl min-w-0 border border-gray-50 markdown-content break-words";

  if (isUser) {
    bubble.textContent = text;
  } else if (window.marked?.parse && window.DOMPurify?.sanitize) {
    bubble.innerHTML = window.DOMPurify.sanitize(window.marked.parse(text));
  } else {
    bubble.textContent = text;
  }

  row.appendChild(bubble);
  messages.appendChild(row);
  return row;
}

async function sendMessage(presetText = "") {
  const userText =
    typeof presetText === "string" && presetText.trim()
      ? presetText.trim()
      : input.value.trim();

  if (!userText || requestPending) return;

  requestPending = true;
  input.value = "";

  const suggestions = document.getElementById("suggestions-container");
  if (suggestions) suggestions.remove();

  appendMessage("user", userText);
  const loadingRow = appendMessage("assistant", "Thinking...");
  scrollContainer.scrollTop = scrollContainer.scrollHeight;

  try {
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: userText })
    });

    const data = await response.json().catch(() => null);

    if (!response.ok) {
      throw new Error(
        typeof data?.error === "string"
          ? data.error
          : "The assistant could not respond. Please try again."
      );
    }

    if (typeof data?.reply !== "string" || !data.reply.trim()) {
      throw new Error("The assistant returned an empty response.");
    }

    loadingRow.remove();
    appendMessage("assistant", data.reply);
  } catch (error) {
    loadingRow.remove();
    appendMessage(
      "assistant",
      error instanceof Error
        ? error.message
        : "Unable to reach the assistant. Please try again."
    );
  } finally {
    requestPending = false;
    scrollContainer.scrollTop = scrollContainer.scrollHeight;
  }
}

function sendPreset(text) {
  return sendMessage(text);
}

input.addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    event.preventDefault();
    sendMessage();
  }
});

window.sendMessage = sendMessage;
window.sendPreset = sendPreset;
