const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || "").replace(
  /\/+$/,
  ""
);

function buildUrl(path) {
  return `${API_BASE_URL}${path}`;
}

async function parseErrorResponse(response) {
  let errorMessage = `Request failed (${response.status})`;
  try {
    const data = await response.json();
    if (data?.error) errorMessage = data.error;
  } catch {
    // Ignore non-JSON error body
  }
  return errorMessage;
}

export async function fetchDishSuggestions(payload, { signal } = {}) {
  const response = await fetch(buildUrl("/api/recipe/dishes"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    signal,
  });

  if (!response.ok) {
    throw new Error(await parseErrorResponse(response));
  }

  const data = await response.json();
  if (!Array.isArray(data?.dishes) || data.dishes.length === 0) {
    throw new Error("No dish ideas returned. Please try again.");
  }

  return data.dishes;
}

export async function streamRecipe(payload, { onToken, signal } = {}) {
  const response = await fetch(buildUrl("/api/recipe/stream"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    signal,
  });

  if (!response.ok) {
    throw new Error(await parseErrorResponse(response));
  }

  if (!response.body) {
    throw new Error("Streaming is not supported in this browser.");
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let fullText = "";

  function processEventBlock(eventBlock) {
    const dataLines = eventBlock
      .split(/\r?\n/)
      .filter((line) => line.startsWith("data:"))
      .map((line) => line.slice(5).trim());

    for (const payloadStr of dataLines) {
      if (!payloadStr) continue;
      const parsed = JSON.parse(payloadStr);
      if (parsed.error) {
        throw new Error(parsed.error);
      }
      if (parsed.token) {
        fullText += parsed.token;
        onToken?.(fullText, parsed.token);
      }
    }
  }

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const events = buffer.split(/\r?\n\r?\n/);
    buffer = events.pop() || "";

    for (const event of events) {
      processEventBlock(event);
    }
  }

  buffer += decoder.decode();
  if (buffer.trim()) {
    processEventBlock(buffer);
  }

  if (!fullText.trim()) {
    throw new Error("No recipe content was received. Please try again.");
  }

  return fullText;
}

export async function fetchIngredientSwap(payload, { signal } = {}) {
  const response = await fetch(buildUrl("/api/recipe/swap"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    signal,
  });

  if (!response.ok) {
    throw new Error(await parseErrorResponse(response));
  }

  return response.json();
}

export async function fetchPairingIdeas(payload, { signal } = {}) {
  const response = await fetch(buildUrl("/api/recipe/pairings"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    signal,
  });

  if (!response.ok) {
    throw new Error(await parseErrorResponse(response));
  }

  return response.json();
}
