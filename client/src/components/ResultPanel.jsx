function ResultPanel({ result, onRestart }) {
  if (!result) {
    return null;
  }

  return (
    <section className="panel result-panel">
      <div className="section-heading">
        <span className="eyebrow">Hasil Diagnosa</span>
        <h2>{result.title}</h2>
        <p>{result.summary}</p>
      </div>

      <div className="result-grid">
        <article className="result-card">
          <span>Hipotesis</span>
          <strong>{result.goalLabel}</strong>
        </article>
        <article className="result-card">
          <span>Status</span>
          <strong>{result.proven ? "Terbukti" : "Belum terbukti"}</strong>
        </article>
        <article className="result-card">
          <span>Certainty Factor</span>
          <strong>{result.certainty.toFixed(2)}</strong>
        </article>
      </div>

      <div className="result-recommendation">
        <strong>Saran tindak lanjut</strong>
        <p>{result.recommendation}</p>
      </div>

      <button type="button" className="primary-button" onClick={onRestart}>
        Mulai konsultasi baru
      </button>
    </section>
  );
}

export default ResultPanel;
