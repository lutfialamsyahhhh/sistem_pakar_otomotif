function ResultPanel({ result, onRestart }) {
  if (!result) {
    return null;
  }

  const certaintyPercent = Math.round(result.certainty * 100);

  return (
    <section className={`panel result-panel ${result.proven ? "is-proven" : "is-unproven"}`}>
      <div className="section-heading section-heading--split">
        <div>
          <span className="eyebrow">Hasil Diagnosa</span>
          <h2>{result.title}</h2>
          <p>{result.summary}</p>
        </div>
        <div className="result-badge">
          <span>Status</span>
          <strong>{result.proven ? "Terverifikasi" : "Belum final"}</strong>
        </div>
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
          <div className="certainty-bar" aria-hidden="true">
            <span style={{ width: `${certaintyPercent}%` }} />
          </div>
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
