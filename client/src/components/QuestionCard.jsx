const ANSWERS = [
  { label: "Ya, sangat yakin", value: true, confidence: 1, note: "CF input 1.00" },
  { label: "Ya, cukup yakin", value: true, confidence: 0.7, note: "CF input 0.70" },
  { label: "Ya, namun ragu", value: true, confidence: 0.4, note: "CF input 0.40" },
  { label: "Tidak", value: false, confidence: 0, note: "Premis ditolak" }
];

function QuestionCard({ question, onAnswer, onToggleWhy, showWhy, isSubmitting }) {
  if (!question) {
    return null;
  }

  return (
    <section className="panel question-panel">
      <div className="question-panel__header">
        <div>
          <span className="eyebrow">Pertanyaan Aktif</span>
          <h3>{question.prompt}</h3>
          <div className="question-inline-note">
            <span>Premis yang diverifikasi</span>
            <strong>{question.label}</strong>
          </div>
        </div>
        <button type="button" className="link-button" onClick={onToggleWhy}>
          {showWhy ? "Sembunyikan Mengapa?" : "Mengapa?"}
        </button>
      </div>

      <p className="question-hint">{question.hint}</p>

      {showWhy && question.why && (
        <div className="explanation-box">
          <strong>{question.why.title}</strong>
          <p>{question.why.summary}</p>
          <ul className="detail-list">
            <li>Hipotesis aktif: {question.why.goalLabel}</li>
            <li>Aturan: {question.why.ruleLabel}</li>
            <li>Premis belum terverifikasi: {question.why.missingFactLabel}</li>
            <li>Jalur DFS: {question.why.path.join(" -> ")}</li>
          </ul>
        </div>
      )}

      <div className="answer-grid">
        {ANSWERS.map((answer) => (
          <button
            key={answer.label}
            type="button"
            className={`answer-button ${answer.value ? "is-affirmative" : "is-negative"}`}
            onClick={() => onAnswer(question.factId, answer.value, answer.confidence)}
            disabled={isSubmitting}
          >
            <span>{answer.label}</span>
            <small>{answer.note}</small>
          </button>
        ))}
      </div>
    </section>
  );
}

export default QuestionCard;
