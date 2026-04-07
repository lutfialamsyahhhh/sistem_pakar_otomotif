const ANSWERS = [
  { label: "Ya, yakin", value: true, confidence: 1 },
  { label: "Ya, cukup yakin", value: true, confidence: 0.7 },
  { label: "Ya, sedikit ragu", value: true, confidence: 0.4 },
  { label: "Tidak", value: false, confidence: 0 }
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
            className="answer-button"
            onClick={() => onAnswer(question.factId, answer.value, answer.confidence)}
            disabled={isSubmitting}
          >
            {answer.label}
          </button>
        ))}
      </div>
    </section>
  );
}

export default QuestionCard;
