function ReasoningTrace({ steps, isVisible, onToggle }) {
  if (!steps?.length) {
    return null;
  }

  return (
    <section className="panel trace-panel">
      <div className="question-panel__header">
        <div>
          <span className="eyebrow">Explanation Facility</span>
          <h3>Bagaimana sistem mengambil keputusan?</h3>
        </div>
        <button type="button" className="link-button" onClick={onToggle}>
          {isVisible ? "Tutup Bagaimana?" : "Bagaimana?"}
        </button>
      </div>

      {isVisible && (
        <ol className="trace-list">
          {steps.map((step, index) => (
            <li key={`${step}-${index}`}>{step}</li>
          ))}
        </ol>
      )}
    </section>
  );
}

export default ReasoningTrace;
