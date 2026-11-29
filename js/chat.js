import { askShail } from "./api-config.js";

const $ = selector => document.querySelector(selector);
const openButton = $("#aiChatOpen");
const backdrop = $("#aiChatBackdrop");
const closeButton = $("#aiChatClose");
const form = $("#aiChatForm");
const input = $("#aiChatInput");
const sendButton = $("#aiChatSend");
const voiceButton = $("#aiVoiceToggle");
const readAloudButton = $("#aiReadAloud");
const messagesElement = $("#aiChatMessages");
const status = $("#aiChatStatus");
const conversation = [];

if (!openButton || !backdrop || !closeButton || !form || !input || !sendButton || !messagesElement || !status) {
    console.error("The SHAIL AI chat could not start because its page elements are missing.");
} else {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    let recognition = null;
    let voiceListening = false;
    let readRepliesAloud = false;
    if (SpeechRecognition && voiceButton) {
        recognition = new SpeechRecognition();
        recognition.lang = navigator.language || "en-IN";
        recognition.continuous = false;
        recognition.interimResults = false;
        recognition.onstart = () => {
            voiceListening = true;
            voiceButton.classList.add("listening");
            voiceButton.setAttribute("aria-label", "Stop listening");
            status.textContent = "Listening… speak your question.";
        };
        recognition.onresult = event => {
            const transcript = Array.from(event.results)
                .map(result => result[0]?.transcript || "")
                .join(" ")
                .trim();
            if (!transcript) {
                status.textContent = "I didn’t catch that. Tap the microphone and try again.";
                return;
            }
            input.value = transcript.slice(0, 700);
            status.textContent = "Sending your voice question...";
            form.requestSubmit();
        };
        recognition.onerror = event => {
            const messages = {
                "not-allowed": "Microphone permission was denied. Allow microphone access in your browser settings.",
                "service-not-allowed": "Voice recognition is unavailable. You can type your question instead.",
                "no-speech": "No speech was detected. Tap the microphone and try again.",
                network: "The browser’s speech service could not connect. You can type your question instead."
            };
            status.textContent = messages[event.error] || "Voice input failed. You can type your question instead.";
        };
        recognition.onend = () => {
            voiceListening = false;
            voiceButton.classList.remove("listening");
            voiceButton.setAttribute("aria-label", "Ask SHAIL AI by voice");
        };
    } else if (voiceButton) {
        voiceButton.hidden = true;
    }

    if (!("speechSynthesis" in window) && readAloudButton) {
        readAloudButton.disabled = true;
        readAloudButton.title = "Spoken replies are not supported in this browser";
        readAloudButton.setAttribute("aria-label", "Spoken replies are not supported in this browser");
    }

    const speakReply = text => {
        if (!readRepliesAloud || !("speechSynthesis" in window)) return;
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = navigator.language || "en-IN";
        window.speechSynthesis.speak(utterance);
    };

    const closeChat = () => {
        if (voiceListening) recognition.stop();
        if ("speechSynthesis" in window) window.speechSynthesis.cancel();
        backdrop.classList.remove("active");
        backdrop.setAttribute("aria-hidden", "true");
        openButton.focus();
    };

    const addMessage = (role, text) => {
        const message = document.createElement("article");
        message.className = `ai-chat-message ${role}`;

        const label = document.createElement("span");
        label.className = "ai-chat-message-label";
        label.textContent = role === "user" ? "You" : "SHAIL AI";

        const content = document.createElement("p");
        content.textContent = text;

        message.append(label, content);
        messagesElement.appendChild(message);
        messagesElement.scrollTop = messagesElement.scrollHeight;
    };

    openButton.addEventListener("click", () => {
        backdrop.classList.add("active");
        backdrop.setAttribute("aria-hidden", "false");
        input.focus();
    });

    closeButton.addEventListener("click", closeChat);
    backdrop.addEventListener("click", event => {
        if (event.target === backdrop) closeChat();
    });

    document.addEventListener("keydown", event => {
        if (event.key === "Escape" && backdrop.classList.contains("active")) {
            closeChat();
        }
    });

    voiceButton?.addEventListener("click", () => {
        if (!recognition) {
            status.textContent = "Voice input isn’t available in this browser. You can type your question.";
            return;
        }
        if (voiceListening) {
            recognition.stop();
            return;
        }
        status.textContent = "";
        try {
            recognition.start();
        } catch (error) {
            console.error("Could not start SHAIL AI voice input.", error);
            status.textContent = "Voice input could not start. Check microphone permission or type your question.";
        }
    });

    readAloudButton?.addEventListener("click", () => {
        readRepliesAloud = !readRepliesAloud;
        readAloudButton.setAttribute("aria-pressed", String(readRepliesAloud));
        readAloudButton.setAttribute("aria-label", readRepliesAloud ? "Turn off spoken replies" : "Turn on spoken replies");
        readAloudButton.title = readRepliesAloud ? "Turn off spoken replies" : "Turn on spoken replies";
        if (!readRepliesAloud && "speechSynthesis" in window) window.speechSynthesis.cancel();
    });

    form.addEventListener("submit", async event => {
        event.preventDefault();
        const question = input.value.trim();
        if (!question || sendButton.disabled) return;

        const nextConversation = [...conversation.slice(-8), { role: "user", text: question }];
        addMessage("user", question);
        input.value = "";
        sendButton.disabled = true;
        input.disabled = true;
        status.textContent = "SHAIL AI is thinking...";

        try {
            const result = await askShail(nextConversation);
            if (typeof result.answer !== "string" || !result.answer.trim()) {
                throw new Error("SHAIL AI returned an empty answer. Please try again.");
            }
            addMessage("model", result.answer);
            speakReply(result.answer);
            conversation.splice(0, conversation.length, ...nextConversation, {
                role: "model",
                text: result.answer
            });
        } catch (error) {
            console.error("Unable to get a response from SHAIL AI.", error);
            addMessage("model", error.message || "I couldn't connect just now. Please try again or contact SHAIL on WhatsApp.");
        } finally {
            sendButton.disabled = false;
            input.disabled = false;
            status.textContent = "";
            input.focus();
        }
    });
}
