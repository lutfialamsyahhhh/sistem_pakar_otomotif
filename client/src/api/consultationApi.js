const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:4000/api";

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...(options.headers ?? {})
    },
    ...options
  });

  const payload = await response.json().catch(() => ({}));

  if (!response.ok) {
    const message = payload?.error ?? "Terjadi kesalahan saat menghubungi server inferensi.";
    throw new Error(message);
  }

  return payload;
}

export function fetchGoals() {
  return request("/goals");
}

export function startConsultation(goalId) {
  return request("/consultations/start", {
    method: "POST",
    body: JSON.stringify({ goalId })
  });
}

export function answerQuestion(sessionId, factId, value, confidence) {
  return request(`/consultations/${sessionId}/answer`, {
    method: "POST",
    body: JSON.stringify({ factId, value, confidence })
  });
}

export function fetchWhy(sessionId) {
  return request(`/consultations/${sessionId}/why`);
}

export function fetchHow(sessionId) {
  return request(`/consultations/${sessionId}/how`);
}

export function resetConsultation(sessionId) {
  return request(`/consultations/${sessionId}`, {
    method: "DELETE"
  });
}
