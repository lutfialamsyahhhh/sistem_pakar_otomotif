class InferenceEngine {
  constructor(knowledgeBase) {
    this.knowledgeBase = knowledgeBase;
  }

  evaluate(session) {
    const context = {
      session,
      goalStack: [],
      ruleStack: [],
      trace: [],
      howSteps: []
    };

    session.currentQuestion = null;
    const outcome = this.prove(session.goalId, context);

    session.trace = context.trace;
    session.reasoningLog = context.howSteps;

    if (outcome.status === "question") {
      session.lastResult = null;
      return this.buildQuestionPayload(session, outcome.question);
    }

    const goal = this.knowledgeBase.goalsById.get(session.goalId);
    const certainty = this.round(outcome.cf ?? 0);

    const result = {
      title: outcome.proven ? "Hipotesis berhasil diverifikasi" : "Hipotesis belum dapat diverifikasi",
      goalId: session.goalId,
      goalLabel: goal.label,
      proven: outcome.proven,
      certainty,
      summary: outcome.proven
        ? `Sistem menemukan jalur aturan yang mendukung hipotesis ${goal.label} dengan tingkat keyakinan ${certainty.toFixed(2)}.`
        : `Fakta yang tersedia belum cukup untuk membuktikan hipotesis ${goal.label}.`,
      recommendation: goal.recommendation
    };

    session.lastResult = result;

    return {
      phase: "result",
      sessionId: session.id,
      goal,
      question: null,
      result,
      workingMemory: this.serializeWorkingMemory(session),
      how: session.reasoningLog
    };
  }

  prove(targetId, context) {
    const { session, goalStack, ruleStack, trace } = context;

    if (goalStack.includes(targetId)) {
      trace.push({
        kind: "cycle-detected",
        targetId,
        path: this.toLabelPath(goalStack)
      });

      this.addHow(context, `Siklus aturan terdeteksi pada ${this.label(targetId)}, sehingga cabang ini dihentikan.`);
      return { status: "complete", proven: false, cf: 0 };
    }

    goalStack.push(targetId);

    try {
      this.addHow(context, `Memeriksa target ${this.label(targetId)}.`);
      trace.push({
        kind: "goal-enter",
        targetId,
        path: this.toLabelPath(goalStack)
      });

      const known = session.workingMemory[targetId];

      if (known) {
        trace.push({
          kind: "working-memory-hit",
          targetId,
          value: known.value,
          cf: known.cf,
          source: known.source,
          path: this.toLabelPath(goalStack)
        });

        this.addHow(
          context,
          known.value
            ? `Fakta ${this.label(targetId)} sudah ada di working memory dengan CF ${this.round(known.cf).toFixed(2)}.`
            : `Fakta ${this.label(targetId)} sudah dibantah oleh jawaban pengguna sebelumnya.`
        );

        return {
          status: "complete",
          proven: known.value,
          cf: known.value ? this.round(known.cf) : 0,
          source: known.source
        };
      }

      const askableFact = this.knowledgeBase.factsById.get(targetId);

      if (askableFact?.askable) {
        const question = this.buildQuestion(targetId, context);

        session.currentQuestion = question;
        trace.push({
          kind: "question-generated",
          targetId,
          question: question.prompt,
          path: this.toLabelPath(goalStack)
        });

        this.addHow(
          context,
          `Sistem membutuhkan fakta ${this.label(targetId)} sebelum dapat melanjutkan pembuktian.`
        );

        return {
          status: "question",
          question
        };
      }

      const candidateRules = this.knowledgeBase.rulesByConclusion.get(targetId) ?? [];

      if (candidateRules.length === 0) {
        trace.push({
          kind: "no-rule",
          targetId,
          path: this.toLabelPath(goalStack)
        });

        this.addHow(
          context,
          `Tidak ada aturan produksi yang dapat menyimpulkan ${this.label(targetId)}.`
        );

        return { status: "complete", proven: false, cf: 0 };
      }

      for (const rule of candidateRules) {
        ruleStack.push(rule);

        try {
          this.addHow(
            context,
            `Menguji aturan ${rule.id}: jika ${rule.premises.map((premise) => this.label(premise)).join(", ")} maka ${this.label(rule.conclusion)}.`
          );

          trace.push({
            kind: "rule-enter",
            ruleId: rule.id,
            targetId,
            premises: rule.premises,
            path: this.toLabelPath(goalStack)
          });

          const premiseCfs = [];
          let failedPremise = null;

          for (const premiseId of rule.premises) {
            const premiseResult = this.prove(premiseId, context);

            if (premiseResult.status === "question") {
              trace.push({
                kind: "rule-paused",
                ruleId: rule.id,
                pendingPremise: premiseId,
                path: this.toLabelPath(goalStack)
              });

              return premiseResult;
            }

            if (!premiseResult.proven) {
              failedPremise = premiseId;
              trace.push({
                kind: "rule-failed",
                ruleId: rule.id,
                failedPremise,
                path: this.toLabelPath(goalStack)
              });

              this.addHow(
                context,
                `Aturan ${rule.id} gagal karena premis ${this.label(failedPremise)} tidak terbukti.`
              );

              break;
            }

            premiseCfs.push(premiseResult.cf);
          }

          if (failedPremise) {
            continue;
          }

          const conclusionCf = this.calculateConclusionCf(rule.cf, premiseCfs);
          session.workingMemory[targetId] = {
            value: true,
            cf: conclusionCf,
            source: "derived",
            ruleId: rule.id,
            updatedAt: new Date().toISOString()
          };

          trace.push({
            kind: "rule-satisfied",
            ruleId: rule.id,
            targetId,
            cf: conclusionCf,
            path: this.toLabelPath(goalStack)
          });

          this.addHow(
            context,
            `Aturan ${rule.id} terpenuhi. ${this.label(targetId)} dinyatakan benar dengan CF ${conclusionCf.toFixed(2)}.`
          );

          return {
            status: "complete",
            proven: true,
            cf: conclusionCf,
            ruleId: rule.id
          };
        } finally {
          ruleStack.pop();
        }
      }

      this.addHow(context, `Semua aturan untuk ${this.label(targetId)} telah diuji dan belum ada yang terpenuhi.`);
      return { status: "complete", proven: false, cf: 0 };
    } finally {
      goalStack.pop();
    }
  }

  buildQuestion(factId, context) {
    const fact = this.knowledgeBase.factsById.get(factId);
    const activeRule = context.ruleStack.at(-1);
    const goal = this.knowledgeBase.goalsById.get(context.session.goalId);

    return {
      factId,
      label: fact.label,
      prompt: fact.question,
      hint: fact.hint,
      why: {
        title: "Fakta ini diperlukan untuk melanjutkan pembuktian",
        summary: activeRule
          ? `Sistem sedang memverifikasi aturan ${activeRule.id} untuk mendukung hipotesis ${goal.label}.`
          : `Sistem membutuhkan fakta ini untuk memverifikasi hipotesis ${goal.label}.`,
        goalLabel: goal.label,
        ruleLabel: activeRule
          ? `${activeRule.id} - ${activeRule.explanation}`
          : "Verifikasi langsung terhadap hipotesis",
        missingFactLabel: fact.label,
        path: this.toLabelPath(context.goalStack)
      }
    };
  }

  buildQuestionPayload(session, question) {
    return {
      phase: "question",
      sessionId: session.id,
      goal: this.knowledgeBase.goalsById.get(session.goalId),
      question,
      result: null,
      workingMemory: this.serializeWorkingMemory(session),
      how: session.reasoningLog
    };
  }

  serializeWorkingMemory(session) {
    return Object.entries(session.workingMemory).map(([factId, entry]) => ({
      factId,
      label: this.label(factId),
      value: entry.value,
      cf: this.round(entry.cf ?? 0),
      source: entry.source,
      ruleId: entry.ruleId ?? null
    }));
  }

  calculateConclusionCf(ruleCf, premiseCfs) {
    const premiseSupport = premiseCfs.length > 0 ? Math.min(...premiseCfs) : 1;
    return this.round(ruleCf * premiseSupport);
  }

  label(symbolId) {
    return this.knowledgeBase.getLabel(symbolId);
  }

  toLabelPath(path) {
    return path.map((symbolId) => this.label(symbolId));
  }

  addHow(context, message) {
    const previous = context.howSteps.at(-1);

    if (previous !== message) {
      context.howSteps.push(message);
    }
  }

  round(value) {
    return Number(value.toFixed(2));
  }
}

export default InferenceEngine;
