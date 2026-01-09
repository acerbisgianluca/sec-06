import { SimplePool } from "https://esm.sh/nostr-tools@2.19.4/pool";
import { normalizeURL } from "https://esm.sh/nostr-tools@2.19.4/utils";

const DEFAULT_RELAYS = [
  "wss://relay.nostr.net",
  "wss://relay.primal.net",
];

const relayInput = document.getElementById("relay-input");
const addRelayBtn = document.getElementById("add-relay-btn");
const restartBtn = document.getElementById("restart-btn");
const relayListEl = document.getElementById("relay-list");
const messagesEl = document.getElementById("messages");
const foundCountEl = document.getElementById("found-count");
const statusTextEl = document.getElementById("status-text");

const pool = new SimplePool({ enableReconnect: true });
let relays = loadRelays();
let sub = null;
let foundSet = new Set();
let stopped = false;

function loadRelays() {
  try {
    const raw = localStorage.getItem("nostr-relays");
    if (!raw) return [...DEFAULT_RELAYS];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) return parsed;
  } catch (e) {
    console.warn("Failed to load relays, using defaults", e);
  }
  return [...DEFAULT_RELAYS];
}

function saveRelays() {
  localStorage.setItem("nostr-relays", JSON.stringify(relays));
}

function isValidRelay(url) {
  try {
    normalizeURL(url);
    return true;
  } catch {
    return false;
  }
}

function renderRelays() {
  relayListEl.innerHTML = "";
  relays.forEach((url, idx) => {
    const li = document.createElement("li");
    li.className = "flex items-center justify-between gap-2 p-3 border border-gray-200 rounded-lg bg-gray-50";

    const span = document.createElement("span");
    span.className = "text-sm break-all";
    span.textContent = url;

    const actions = document.createElement("div");
    actions.className = "flex gap-2";

    const delBtn = document.createElement("button");
    delBtn.className = "px-2 py-1 text-sm bg-red-100 text-red-700 border border-red-300 rounded hover:bg-red-200 transition";
    delBtn.textContent = "Delete";
    delBtn.addEventListener("click", () => {
      relays.splice(idx, 1);
      saveRelays();
      renderRelays();
      restartSubscription();
    });

    actions.appendChild(delBtn);
    li.appendChild(span);
    li.appendChild(actions);
    relayListEl.appendChild(li);
  });
}

function setStatus(msg) {
  statusTextEl.textContent = msg || "";
}

function resetFound() {
  foundSet.clear();
  stopped = false;
  foundCountEl.textContent = "0";
  messagesEl.innerHTML = "";
  setStatus("");
}

function addFound(lud16, pubkey) {
  const key = lud16.trim().toLowerCase();
  if (!key) return;
  if (foundSet.has(key)) return;
  foundSet.add(key);
  foundCountEl.textContent = String(foundSet.size);

  const card = document.createElement("div");
  card.className = "p-3 bg-white border border-gray-200 rounded-lg";
  const title = document.createElement("div");
  title.textContent = `Found: ${lud16}`;
  const meta = document.createElement("div");
  meta.className = "text-xs text-gray-500 mt-1";
  if (pubkey) {
    meta.textContent = "from ";
    const link = document.createElement("a");
    link.href = `https://primal.net/p/${pubkey}`;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.className = "text-blue-600 hover:underline";
    link.textContent = pubkey;
    meta.appendChild(link);
  }
  card.appendChild(title);
  card.appendChild(meta);
  messagesEl.prepend(card);

  if (foundSet.size >= 21 && !stopped) {
    stopped = true;
    setStatus("Stopped after 21 addresses.");
    if (sub) {
      try { sub.close(); } catch (_) {}
    }
  }
}

function restartSubscription() {
  if (sub) {
    try { sub.close(); } catch (_) {}
  }
  sub = null;

  if (!relays || relays.length === 0) {
    setStatus("No relays configured.");
    return;
  }

  resetFound();
  setStatus("Subscribing to kind 0 events…");

  try {
    sub = pool.subscribe(
      relays,
      { kinds: [0] },
      {
        onevent(event) {
          try {
            const content = JSON.parse(event.content ?? "{}");
            const lud16 = content?.lud16;
            if (typeof lud16 === "string" && lud16.includes("@")) {
              addFound(lud16, event.pubkey);
            }
          } catch (e) {
            // Ignore malformed JSON
          }
        },
        onerror(err) {
          console.warn("Subscription error", err);
        }
      }
    );
  } catch (e) {
    console.error("Failed to subscribe", e);
    setStatus("Failed to subscribe. Check relays.");
  }
}

addRelayBtn.addEventListener("click", () => {
  const url = relayInput.value.trim();
  if (!isValidRelay(url)) {
    setStatus("Enter a valid wss:// relay URL.");
    return;
  }
  if (relays.includes(url)) {
    setStatus("Relay already exists.");
    return;
  }
  relays.push(url);
  saveRelays();
  relayInput.value = "";
  renderRelays();
  restartSubscription();
});

restartBtn.addEventListener("click", () => {
  restartSubscription();
});

renderRelays();
restartSubscription();
