import { useEffect, useMemo, useState } from "react";
import {
  answerQuestion,
  fetchGoals,
  fetchHow,
  fetchWhy,
  resetConsultation,
  startConsultation
} from "../api/consultationApi.js";
import GoalSelector from "./GoalSelector.jsx";
import QuestionCard from "./QuestionCard.jsx";
import ReasoningTrace from "./ReasoningTrace.jsx";
import ResultPanel from "./ResultPanel.jsx";

const INITIAL_CONSULTATION = {
  sessionId: null,
  goal: null,
  question: null,
  result: null,
  workingMemory: [],
  how: []
};

function ConsultationContainer() {
  const [goals, setGoals] = useState([]);
  const [selectedGoalId, setSelectedGoalId] = useState("");
  const [consultation, setConsultation] = useState(INITIAL_CONSULTATION);
  const [isBootstrapping, setIsBootstrapping] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [showWhy, setShowWhy] = useState(false);
  const [showHow, setShowHow] = useState(false);

  useEffect(() => {
    let isActive = true;

    async function loadGoals() {
      try {
        const payload = await fetchGoals();
        if (isActive) {
          setGoals(payload.goals ?? []);
        }
      } catch (requestError) {
        if (isActive) {
          setError(requestError.message);
        }
      } finally {
        if (isActive) {
          setIsBootstrapping(false);
        }
      }
    }

    loadGoals();

    return () => {
      isActive = false;
    };
  }, []);

  async function handleStartConsultation(goalId) {
    setSelectedGoalId(goalId);
    setError("");
    setShowWhy(false);
    setShowHow(false);
    setIsSubmitting(true);

    try {
      const payload = await startConsultation(goalId);
      setConsultation({
        sessionId: payload.sessionId,
        goal: payload.goal,
        question: payload.question,
        result: payload.result,
        workingMemory: payload.workingMemory ?? [],
        how: payload.how ?? []
      });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleAnswer(factId, value, confidence) {
    if (!consultation.sessionId) {
      return;
    }

    setError("");
    setShowWhy(false);
    setIsSubmitting(true);

    try {
      const payload = await answerQuestion(consultation.sessionId, factId, value, confidence);
      setConsultation((previous) => ({
        ...previous,
        goal: payload.goal,
        question: payload.question,
        result: payload.result,
        workingMemory: payload.workingMemory ?? [],
        how: payload.how ?? previous.how
      }));
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleToggleWhy() {
    if (!consultation.sessionId || !consultation.question) {
      return;
    }

    setError("");

    if (showWhy) {
      setShowWhy(false);
      return;
    }

    try {
      const payload = await fetchWhy(consultation.sessionId);
      setConsultation((previous) => ({
        ...previous,
        question: previous.question
          ? {
              ...previous.question,
              why: payload.why
            }
          : previous.question
      }));
      setShowWhy(true);
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function handleToggleHow() {
    if (!consultation.sessionId || !consultation.result) {
      return;
    }

    if (showHow) {
      setShowHow(false);
      return;
    }

    try {
      const payload = await fetchHow(consultation.sessionId);
      setConsultation((previous) => ({
        ...previous,
        how: payload.how ?? previous.how
      }));
      setShowHow(true);
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function handleRestart() {
    if (consultation.sessionId) {
      try {
        await resetConsultation(consultation.sessionId);
      } catch (requestError) {
        setError(requestError.message);
      }
    }

    setSelectedGoalId("");
    setShowWhy(false);
    setShowHow(false);
    setConsultation(INITIAL_CONSULTATION);
  }

  const knownFacts = useMemo(
    () => consultation.workingMemory.filter((fact) => fact.source === "user"),
    [consultation.workingMemory]
  );

  return (
    <main className="app-shell">
      <section className="hero">
        <div className="hero__copy">
          <span className="eyebrow">Professional Expert System</span>
          <h1>Sistem Pakar Otomotif berbasis Backward Chaining dan DFS</h1>
          <p>
            Lingkungan konsultasi ini memulai inferensi dari hipotesis kerusakan, menyimpan fakta
            per sesi, lalu menjelaskan alasan setiap pertanyaan dan jalur keputusan akhirnya.
          </p>
        </div>
        <div className="hero__stat-card">
          <span>Inference Stack</span>
          <strong>Recursive DFS</strong>
          <small>Working memory per sesi mencegah pertanyaan berulang.</small>
        </div>
      </section>

      <GoalSelector
        goals={goals}
        isLoading={isBootstrapping || isSubmitting}
        selectedGoalId={selectedGoalId}
        onSelectGoal={handleStartConsultation}
      />

      {error && <div className="panel error-banner">{error}</div>}

      {consultation.goal && (
        <section className="panel status-panel">
          <div>
            <span className="eyebrow">Sesi Konsultasi</span>
            <h2>{consultation.goal.label}</h2>
            <p>{consultation.goal.description}</p>
          </div>
          <div className="memory-chip-group">
            {knownFacts.length === 0 && <span className="memory-chip">Belum ada fakta pengguna</span>}
            {knownFacts.map((fact) => (
              <span key={fact.factId} className="memory-chip">
                {fact.label}: {fact.value ? `Ya (${fact.cf.toFixed(2)})` : "Tidak"}
              </span>
            ))}
          </div>
        </section>
      )}

      <QuestionCard
        question={consultation.question}
        onAnswer={handleAnswer}
        onToggleWhy={handleToggleWhy}
        showWhy={showWhy}
        isSubmitting={isSubmitting}
      />

      <ResultPanel result={consultation.result} onRestart={handleRestart} />

      {consultation.result && (
        <ReasoningTrace steps={consultation.how} isVisible={showHow} onToggle={handleToggleHow} />
      )}
    </main>
  );
}

export default ConsultationContainer;
