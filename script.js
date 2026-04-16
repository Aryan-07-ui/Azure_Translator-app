/**
 * LinguaFlow — Azure Translator Dashboard
 * script.js — Main application logic
 *
 * Uses Azure Cognitive Services Translator v3.0
 * Endpoint: https://api.cognitive.microsofttranslator.com/translate
 */

/* ============================================================
   CONSTANTS
   ============================================================ */

const AZURE_ENDPOINT = "https://api.cognitive.microsofttranslator.com/translate?api-version=3.0";

/** Map of language codes to display names (for stats strip) */
const LANG_NAMES = {
  "es": "Spanish", "fr": "French", "de": "German", "it": "Italian",
  "pt": "Portuguese", "nl": "Dutch", "ru": "Russian", "ja": "Japanese",
  "zh-Hans": "Chinese (Simp.)", "zh-Hant": "Chinese (Trad.)",
  "ko": "Korean", "ar": "Arabic", "hi": "Hindi", "tr": "Turkish",
  "pl": "Polish", "sv": "Swedish", "da": "Danish", "fi": "Finnish",
  "el": "Greek", "he": "Hebrew", "uk": "Ukrainian", "th": "Thai",
  "vi": "Vietnamese", "id": "Indonesian",
};

/* ============================================================
   DOM REFERENCES
   ============================================================ */

const $ = (id) => document.getElementById(id);

const apiKeyInput      = $("apiKey");
const apiRegionInput   = $("apiRegion");
const sourceTextArea   = $("sourceText");
const targetLangSelect = $("targetLang");
const translateBtn     = $("translateBtn");
const charCounter      = $("charCounter");
const toggleApiKeyBtn  = $("toggleApiKey");
const toggleCredsBtn   = $("toggleCreds");
const credsBody        = $("credsBody");
const copyBtn          = $("copyBtn");
const toast            = $("toast");

// Output sections
const emptyState   = $("emptyState");
const loadingState = $("loadingState");
const errorState   = $("errorState");
const resultState  = $("resultState");
const resultText   = $("resultText");
const detectedLang = $("detectedLang");
const outputLangBadge = $("outputLangBadge");
const statsStrip   = $("statsStrip");

// Error spans
const apiKeyError     = $("apiKeyError");
const apiRegionError  = $("apiRegionError");
const sourceTextError = $("sourceTextError");
const targetLangError = $("targetLangError");

/* ============================================================
   STATE
   ============================================================ */

let isLoading       = false;
let lastTranslation = "";
let toastTimer      = null;
let credsCollapsed  = false;

/* ============================================================
   UTILITIES
   ============================================================ */

/**
 * Show one of the output sections, hide the rest.
 * @param {'empty'|'loading'|'error'|'result'} which
 */
function showOutput(which) {
  emptyState.style.display   = which === "empty"   ? "flex" : "none";
  loadingState.style.display = which === "loading" ? "flex" : "none";
  errorState.style.display   = which === "error"   ? "flex" : "none";
  resultState.style.display  = which === "result"  ? "block" : "none";
  copyBtn.style.display      = which === "result"  ? "flex" : "none";
}

/**
 * Display a toast notification.
 * @param {string} message
 * @param {'success'|'error'|''} type
 */
function showToast(message, type = "") {
  if (toastTimer) clearTimeout(toastTimer);
  toast.textContent = message;
  toast.className = `toast${type ? ` toast--${type}` : ""} show`;
  toastTimer = setTimeout(() => {
    toast.classList.remove("show");
  }, 2800);
}

/**
 * Set a field into error state with a message.
 * @param {HTMLElement} input - input/textarea/select element
 * @param {HTMLElement} errEl - span for error message
 * @param {string} message
 */
function setFieldError(input, errEl, message) {
  input.classList.add("error");
  errEl.textContent = message;
}

/** Clear a single field's error state. */
function clearFieldError(input, errEl) {
  input.classList.remove("error");
  errEl.textContent = "";
}

/** Clear all field errors. */
function clearAllErrors() {
  clearFieldError(apiKeyInput, apiKeyError);
  clearFieldError(apiRegionInput, apiRegionError);
  clearFieldError(sourceTextArea, sourceTextError);
  clearFieldError(targetLangSelect, targetLangError);
}

/**
 * Count words in a string.
 * @param {string} str
 * @returns {number}
 */
function countWords(str) {
  return str.trim() === "" ? 0 : str.trim().split(/\s+/).length;
}

/* ============================================================
   VALIDATION
   ============================================================ */

/**
 * Validate all required inputs before translation.
 * Returns true if valid, false if any field has an error.
 */
function validate() {
  let valid = true;
  clearAllErrors();

  const apiKey = apiKeyInput.value.trim();
  const region = apiRegionInput.value.trim();
  const text   = sourceTextArea.value.trim();
  const lang   = targetLangSelect.value;

  if (!apiKey) {
    setFieldError(apiKeyInput, apiKeyError, "API key is required.");
    valid = false;
  } else if (apiKey.length < 10) {
    setFieldError(apiKeyInput, apiKeyError, "This doesn't look like a valid key.");
    valid = false;
  }

  if (!region) {
    setFieldError(apiRegionInput, apiRegionError, "Region is required (e.g. eastus).");
    valid = false;
  }

  if (!text) {
    setFieldError(sourceTextArea, sourceTextError, "Please enter some text to translate.");
    valid = false;
  }

  if (!lang) {
    setFieldError(targetLangSelect, targetLangError, "Please select a target language.");
    valid = false;
  }

  return valid;
}

/* ============================================================
   TRANSLATION — AZURE API CALL
   ============================================================ */

/**
 * Translate text using Azure Cognitive Services Translator v3.0
 * @param {string} text        - Source text to translate
 * @param {string} targetLang  - BCP-47 language tag (e.g. "fr", "ja")
 * @param {string} apiKey      - Azure subscription key
 * @param {string} region      - Azure resource region (e.g. "eastus")
 * @returns {Promise<object>}  - Azure response JSON
 */
async function callAzureTranslator(text, targetLang, apiKey, region) {
  const url = `${AZURE_ENDPOINT}&to=${encodeURIComponent(targetLang)}&includeSentenceLength=true`;

  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Ocp-Apim-Subscription-Key":    apiKey,
      "Ocp-Apim-Subscription-Region": region,
      "Content-Type":                 "application/json",
    },
    body: JSON.stringify([{ Text: text }]),
  });

  if (!response.ok) {
    let errorBody = "";
    try { errorBody = await response.text(); } catch (_) {}

    // Parse Azure error codes when available
    let detail = "";
    try {
      const parsed = JSON.parse(errorBody);
      detail = parsed?.error?.message || parsed?.message || "";
    } catch (_) {
      detail = errorBody.slice(0, 200);
    }

    if (response.status === 401) {
      throw new Error(`Authentication failed (401). Check your API key and region.${detail ? `\n\n${detail}` : ""}`);
    } else if (response.status === 403) {
      throw new Error(`Access denied (403). Your subscription may not have Translator access.`);
    } else if (response.status === 429) {
      throw new Error(`Rate limit exceeded (429). Please wait a moment and try again.`);
    } else if (response.status === 400) {
      throw new Error(`Bad request (400). ${detail || "Check your input text and language code."}`);
    } else {
      throw new Error(`Azure API error (${response.status}). ${detail || "Please check your credentials."}`);
    }
  }

  return response.json();
}

/* ============================================================
   TRANSLATE — MAIN HANDLER
   ============================================================ */

async function handleTranslate() {
  if (isLoading) return;
  if (!validate()) return;

  const apiKey    = apiKeyInput.value.trim();
  const region    = apiRegionInput.value.trim();
  const text      = sourceTextArea.value.trim();
  const lang      = targetLangSelect.value;
  const langName  = LANG_NAMES[lang] || lang;

  // --- Set loading state ---
  isLoading = true;
  translateBtn.disabled = true;
  translateBtn.classList.add("loading");
  showOutput("loading");
  statsStrip.style.display = "none";
  outputLangBadge.textContent = "";

  try {
    const data = await callAzureTranslator(text, lang, apiKey, region);

    // --- Parse result ---
    const translations = data?.[0]?.translations;
    const detectedInfo = data?.[0]?.detectedLanguage;

    if (!translations || translations.length === 0) {
      throw new Error("No translation returned. The API response was empty.");
    }

    const translated = translations[0]?.text || "";
    lastTranslation  = translated;

    // Populate result
    resultText.textContent = translated;

    // Detected language info
    if (detectedInfo?.language) {
      const score   = Math.round((detectedInfo.score || 0) * 100);
      const srcLang = LANG_NAMES[detectedInfo.language] || detectedInfo.language;
      detectedLang.textContent = `Detected source: ${srcLang} (${score}% confidence)`;

      // Update stats
      $("statChars").textContent = translated.length.toLocaleString();
      $("statWords").textContent = countWords(translated).toLocaleString();
      $("statLang").textContent  = srcLang;
      $("statConf").textContent  = `${score}%`;
      statsStrip.style.display   = "grid";
    } else {
      detectedLang.textContent = "";
      statsStrip.style.display = "none";
    }

    // Language badge in card header
    outputLangBadge.textContent = langName.toUpperCase();

    // Show result
    showOutput("result");

  } catch (err) {
    // --- Show error ---
    $("errorMessage").textContent = err.message || "An unexpected error occurred.";
    showOutput("error");
    statsStrip.style.display = "none";
    outputLangBadge.textContent = "";
    console.error("[LinguaFlow] Translation error:", err);

  } finally {
    // --- Reset loading state ---
    isLoading = false;
    translateBtn.disabled = false;
    translateBtn.classList.remove("loading");
  }
}

/* ============================================================
   COPY TO CLIPBOARD
   ============================================================ */

function handleCopy() {
  if (!lastTranslation) return;

  navigator.clipboard.writeText(lastTranslation)
    .then(() => {
      copyBtn.classList.add("copied");
      copyBtn.querySelector("span").textContent = "Copied!";
      showToast("Translation copied to clipboard.", "success");
      setTimeout(() => {
        copyBtn.classList.remove("copied");
        copyBtn.querySelector("span").textContent = "Copy";
      }, 2000);
    })
    .catch(() => {
      // Fallback for older browsers
      try {
        const ta = document.createElement("textarea");
        ta.value = lastTranslation;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
        showToast("Translation copied.", "success");
      } catch (_) {
        showToast("Could not copy to clipboard.", "error");
      }
    });
}

/* ============================================================
   CHARACTER COUNTER
   ============================================================ */

function updateCharCounter() {
  const len = sourceTextArea.value.length;
  const max = 5000;
  charCounter.textContent = `${len.toLocaleString()} / ${max.toLocaleString()}`;

  charCounter.classList.remove("warning", "danger");
  if (len >= max * 0.9) {
    charCounter.classList.add("danger");
  } else if (len >= max * 0.7) {
    charCounter.classList.add("warning");
  }
}

/* ============================================================
   API KEY VISIBILITY TOGGLE
   ============================================================ */

function toggleApiKeyVisibility() {
  const isPassword = apiKeyInput.type === "password";
  apiKeyInput.type = isPassword ? "text" : "password";

  // Swap icon
  const eyeOpen = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none"><path d="M12 4.5C7 4.5 2.73 7.61 1 12C2.73 16.39 7 19.5 12 19.5C17 19.5 21.27 16.39 23 12C21.27 7.61 17 4.5 12 4.5ZM12 17C9.24 17 7 14.76 7 12C7 9.24 9.24 7 12 7C14.76 7 17 9.24 17 12C17 14.76 14.76 17 12 17ZM12 9C10.34 9 9 10.34 9 12C9 13.66 10.34 15 12 15C13.66 15 15 13.66 15 12C15 10.34 13.66 9 12 9Z" fill="currentColor"/></svg>`;
  const eyeOff  = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none"><path d="M12 7C14.76 7 17 9.24 17 12C17 12.65 16.87 13.26 16.64 13.83L19.56 16.75C21.07 15.49 22.26 13.86 22.99 12C21.26 7.61 16.99 4.5 11.99 4.5C10.59 4.5 9.25 4.75 8.01 5.2L10.17 7.36C10.74 7.13 11.35 7 12 7ZM2 4.27L4.28 6.55L4.73 7C3.08 8.3 1.78 10.02 1 12C2.73 16.39 7 19.5 12 19.5C13.55 19.5 15.03 19.2 16.38 18.66L16.8 19.08L19.73 22L21 20.73L3.27 3L2 4.27ZM7.53 9.8L9.08 11.35C9.03 11.56 9 11.78 9 12C9 13.66 10.34 15 12 15C12.22 15 12.44 14.97 12.65 14.92L14.2 16.47C13.53 16.8 12.79 17 12 17C9.24 17 7 14.76 7 12C7 11.21 7.2 10.47 7.53 9.8ZM11.84 9.02L14.99 12.17L15.01 12.01C15.01 10.35 13.67 9.01 12.01 9.01L11.84 9.02Z" fill="currentColor"/></svg>`;
  toggleApiKeyBtn.innerHTML = isPassword ? eyeOff : eyeOpen;
}

/* ============================================================
   CREDENTIALS COLLAPSE TOGGLE
   ============================================================ */

function toggleCredentials() {
  credsCollapsed = !credsCollapsed;
  credsBody.classList.toggle("collapsed", credsCollapsed);
  toggleCredsBtn.classList.toggle("collapsed", credsCollapsed);
}

/* ============================================================
   KEYBOARD SHORTCUTS
   ============================================================ */

/**
 * Ctrl+Enter / Cmd+Enter inside source textarea → trigger translate
 */
function handleTextareaKeydown(e) {
  if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
    e.preventDefault();
    handleTranslate();
  }
}

/* ============================================================
   LIVE INPUT CLEAR — remove error styling as user types
   ============================================================ */

function bindLiveErrorClear(input, errEl) {
  const clearFn = () => clearFieldError(input, errEl);
  input.addEventListener("input",  clearFn);
  input.addEventListener("change", clearFn);
}

/* ============================================================
   INIT
   ============================================================ */

function init() {
  // --- Initial output state ---
  showOutput("empty");

  // --- Event listeners ---
  translateBtn.addEventListener("click", handleTranslate);
  copyBtn.addEventListener("click", handleCopy);
  toggleApiKeyBtn.addEventListener("click", toggleApiKeyVisibility);
  toggleCredsBtn.addEventListener("click", toggleCredentials);
  sourceTextArea.addEventListener("keydown", handleTextareaKeydown);
  sourceTextArea.addEventListener("input", updateCharCounter);

  // Live error clearing
  bindLiveErrorClear(apiKeyInput, apiKeyError);
  bindLiveErrorClear(apiRegionInput, apiRegionError);
  bindLiveErrorClear(sourceTextArea, sourceTextError);
  bindLiveErrorClear(targetLangSelect, targetLangError);

  // --- Restore saved credentials from sessionStorage (convenience) ---
  const savedKey    = sessionStorage.getItem("lf_apiKey");
  const savedRegion = sessionStorage.getItem("lf_region");
  if (savedKey)    apiKeyInput.value    = savedKey;
  if (savedRegion) apiRegionInput.value = savedRegion;

  // Persist credentials in sessionStorage as user types
  apiKeyInput.addEventListener("input", () => {
    sessionStorage.setItem("lf_apiKey", apiKeyInput.value.trim());
  });
  apiRegionInput.addEventListener("input", () => {
    sessionStorage.setItem("lf_region", apiRegionInput.value.trim());
  });

  // Initial char counter
  updateCharCounter();

  console.info("[LinguaFlow] Initialized. Ctrl+Enter to translate.");
}

// Boot
document.addEventListener("DOMContentLoaded", init);
