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

  const hasActiveConsultation = Boolean(consultation.goal);
  const certaintyValue = consultation.result ? consultation.result.certainty.toFixed(2) : "--";
  const heroMetrics = [
    {
      label: "Hipotesis siap",
      value: String(goals.length).padStart(2, "0"),
      detail: "tersedia untuk dibuktikan"
    },
    {
      label: "Working memory",
      value: String(knownFacts.length).padStart(2, "0"),
      detail: "fakta pengguna tersimpan"
    },
    {
      label: "Certainty output",
      value: consultation.result ? certaintyValue : "Idle",
      detail: consultation.result ? "nilai keyakinan akhir" : "menunggu hasil inferensi"
    }
  ];

  const sessionFocus = consultation.result
    ? {
        eyebrow: "Diagnosis Selesai",
        title: "Sistem sudah menyimpulkan hasil konsultasi.",
        description:
          "Buka log Bagaimana? untuk melihat urutan aturan yang dipakai hingga hasil akhir terbentuk.",
        pills: [
          consultation.result.proven ? "Hipotesis tervalidasi" : "Perlu fakta tambahan",
          `CF ${certaintyValue}`,
          "Reasoning log tersedia"
        ]
      }
    : consultation.question
      ? {
          eyebrow: "Premis Aktif",
          title: consultation.question.label,
          description:
            "Pertanyaan aktif menjaga konsultasi tetap fokus pada satu premis penting agar alur inferensi tetap bersih dan dapat dijelaskan.",
          pills: ["Satu pertanyaan aktif", "Goal-driven", "DFS recursive stack"]
        }
      : {
          eyebrow: "Siap Konsultasi",
          title: "Pilih satu hipotesis untuk memulai analisis.",
          description:
            "Sistem akan memulai pembuktian dari goal yang dipilih, lalu turun ke gejala dan sub-goal yang relevan saja.",
          pills: ["Backward chaining", "Session memory", "Explanation facility"]
        };

  return (
    <main className="app-shell">
      <section className="masthead">
        <div className="masthead__copy">
          <span className="eyebrow">Decoupled Expert System</span>
          <h1>Diagnosa motor matic yang lebih tenang, terarah, dan dapat dijelaskan.</h1>
          <p>
            Halaman konsultasi ini dirancang untuk terasa profesional dan bersih, sambil tetap
            menjaga inti sistem pakar: goal-driven backward chaining, session memory, explanation
            facility, dan hasil diagnosa dengan certainty factor.
          </p>
          <div className="signal-row">
            <span className="signal-pill">Backward Chaining</span>
            <span className="signal-pill">Depth-First Search</span>
            <span className="signal-pill">Certainty Factor</span>
            <span className="signal-pill">Working Memory per Sesi</span>
          </div>
        </div>
        <aside className="panel panel--dark masthead__panel">
          <span className="eyebrow eyebrow--light">Command Center</span>
          <div className="metric-list">
            {heroMetrics.map((metric) => (
              <article key={metric.label} className="metric-card">
                <span>{metric.label}</span>
                <strong>{metric.value}</strong>
                <small>{metric.detail}</small>
              </article>
            ))}
          </div>
        </aside>
      </section>

      <section className="overview-grid">
        <article className="overview-card">
          <span className="overview-card__label">Goal-driven</span>
          <strong>Mulai dari dugaan kerusakan</strong>
          <p>
            Sistem tidak menanyakan semua gejala sekaligus. Ia memulai dari hipotesis yang Anda
            pilih lalu menurunkan pembuktian ke premis yang relevan saja.
          </p>
        </article>
        <article className="overview-card">
          <span className="overview-card__label">Traceable</span>
          <strong>Setiap pertanyaan punya alasan</strong>
          <p>
            Tombol Mengapa? memberi konteks aturan aktif, sedangkan Bagaimana? menampilkan jejak
            penalaran akhir secara berurutan.
          </p>
        </article>
        <article className="overview-card">
          <span className="overview-card__label">Efficient Session</span>
          <strong>Fakta tidak ditanyakan dua kali</strong>
          <p>
            Working memory berbasis sesi menyimpan jawaban pengguna agar alur konsultasi tetap
            efisien dan konsisten.
          </p>
        </article>
      </section>

      <GoalSelector
        goals={goals}
        isLoading={isBootstrapping || isSubmitting}
        selectedGoalId={selectedGoalId}
        onSelectGoal={handleStartConsultation}
      />

      {error && <div className="panel error-banner">{error}</div>}

      {hasActiveConsultation && (
        <section className="consultation-grid">
          <section className="panel status-panel">
            <div className="status-panel__head">
              <div>
                <span className="eyebrow">Sesi Konsultasi</span>
                <h2>{consultation.goal.label}</h2>
                <p>{consultation.goal.description}</p>
              </div>
              <div className="status-kicker">
                <span>Mode inferensi</span>
                <strong>Recursive DFS</strong>
              </div>
            </div>

            <div className="memory-block">
              <span className="memory-block__label">Working memory pengguna</span>
              <div className="memory-chip-group">
                {knownFacts.length === 0 && (
                  <span className="memory-chip">Belum ada fakta yang tersimpan</span>
                )}
                {knownFacts.map((fact) => (
                  <span key={fact.factId} className="memory-chip">
                    {fact.label}: {fact.value ? `Ya (${fact.cf.toFixed(2)})` : "Tidak"}
                  </span>
                ))}
              </div>
            </div>
          </section>

          <aside className="panel insight-panel">
            <span className="eyebrow">{sessionFocus.eyebrow}</span>
            <h3>{sessionFocus.title}</h3>
            <p>{sessionFocus.description}</p>
            <div className="insight-pill-row">
              {sessionFocus.pills.map((pill) => (
                <span key={pill} className="insight-pill">
                  {pill}
                </span>
              ))}
            </div>
          </aside>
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
