function GoalSelector({ goals, isLoading, selectedGoalId, onSelectGoal }) {
  return (
    <section className="panel glass-panel">
      <div className="section-heading">
        <span className="eyebrow">Goal-Driven Consultation</span>
        <h2>Pilih dugaan kerusakan terlebih dahulu</h2>
        <p>
          Sistem akan memulai backward chaining dari hipotesis yang Anda pilih, lalu menelusuri
          fakta pendukung satu per satu.
        </p>
      </div>

      <div className="goal-grid">
        {goals.map((goal) => (
          <button
            key={goal.id}
            type="button"
            className={`goal-card ${selectedGoalId === goal.id ? "is-selected" : ""}`}
            onClick={() => onSelectGoal(goal.id)}
            disabled={isLoading}
          >
            <span className="goal-card__badge">{goal.category}</span>
            <strong>{goal.label}</strong>
            <p>{goal.description}</p>
            <small>Rekomendasi awal: {goal.recommendation}</small>
          </button>
        ))}
      </div>
    </section>
  );
}

export default GoalSelector;
