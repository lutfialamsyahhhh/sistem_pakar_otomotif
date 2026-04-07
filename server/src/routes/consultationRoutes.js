import express from "express";
import { knowledgeBase } from "../config/knowledgeBase.js";
import InferenceEngine from "../services/inferenceEngine.js";
import SessionStore from "../services/sessionStore.js";

const router = express.Router();
const sessionStore = new SessionStore({
  ttlMinutes: Number(process.env.SESSION_TTL_MINUTES ?? 30)
});
const inferenceEngine = new InferenceEngine(knowledgeBase);

function getSessionOrFail(sessionId, response) {
  const session = sessionStore.get(sessionId);

  if (!session) {
    response.status(404).json({
      error: "Sesi konsultasi tidak ditemukan atau sudah kedaluwarsa."
    });
    return null;
  }

  sessionStore.touch(session);
  return session;
}

router.get("/goals", (_request, response) => {
  response.json({
    metadata: knowledgeBase.metadata,
    goals: knowledgeBase.goals
  });
});

router.post("/consultations/start", (request, response) => {
  const { goalId } = request.body ?? {};

  if (!goalId || !knowledgeBase.goalsById.has(goalId)) {
    return response.status(400).json({
      error: "Goal tidak valid. Pilih salah satu dugaan kerusakan yang tersedia."
    });
  }

  const session = sessionStore.create(goalId);
  const payload = inferenceEngine.evaluate(session);

  return response.status(201).json(payload);
});

router.post("/consultations/:sessionId/answer", (request, response) => {
  const session = getSessionOrFail(request.params.sessionId, response);

  if (!session) {
    return undefined;
  }

  const { factId, value, confidence } = request.body ?? {};

  if (!session.currentQuestion) {
    return response.status(409).json({
      error: "Tidak ada pertanyaan aktif untuk sesi ini."
    });
  }

  if (factId !== session.currentQuestion.factId) {
    return response.status(409).json({
      error: "Jawaban tidak cocok dengan pertanyaan aktif."
    });
  }

  if (!knowledgeBase.factsById.has(factId)) {
    return response.status(400).json({
      error: "Fakta yang dikirim tidak dikenal oleh knowledge base."
    });
  }

  if (typeof value !== "boolean") {
    return response.status(400).json({
      error: "Nilai jawaban harus boolean."
    });
  }

  const normalizedConfidence = value ? Number(confidence ?? 1) : 0;

  if (Number.isNaN(normalizedConfidence) || normalizedConfidence < 0 || normalizedConfidence > 1) {
    return response.status(400).json({
      error: "Confidence harus berada pada rentang 0 sampai 1."
    });
  }

  sessionStore.recordUserFact(session, factId, value, normalizedConfidence);
  const payload = inferenceEngine.evaluate(session);

  return response.json(payload);
});

router.get("/consultations/:sessionId/why", (request, response) => {
  const session = getSessionOrFail(request.params.sessionId, response);

  if (!session) {
    return undefined;
  }

  if (!session.currentQuestion?.why) {
    return response.status(404).json({
      error: "Belum ada penjelasan aktif karena sesi tidak sedang menunggu jawaban."
    });
  }

  return response.json({
    sessionId: session.id,
    why: session.currentQuestion.why
  });
});

router.get("/consultations/:sessionId/how", (request, response) => {
  const session = getSessionOrFail(request.params.sessionId, response);

  if (!session) {
    return undefined;
  }

  return response.json({
    sessionId: session.id,
    how: session.reasoningLog,
    trace: session.trace
  });
});

router.delete("/consultations/:sessionId", (request, response) => {
  sessionStore.delete(request.params.sessionId);

  return response.json({
    message: "Sesi konsultasi dihapus."
  });
});

export default router;
