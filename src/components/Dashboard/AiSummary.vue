<template>
  <div class="ai-summary-container">
    <div class="summary-header">
      <span class="header-icon">✨</span>
      <h4>AI Financial Insights</h4>
    </div>

    <div v-if="isLoadingSummary" class="loading-summary">Generating insights...</div>
    <p v-else-if="aiSummaryError" class="error-summary">{{ aiSummaryError }}</p>
    <p v-else-if="!aiSummary && !userProfile" class="summary-text info-text">Loading user data...</p>
    <p v-else-if="!aiSummary && goals && goals.length === 0" class="summary-text info-text">Please set up your first goal.</p>
    <p v-else-if="!aiSummary" class="summary-text info-text">Click Regenerate to get your AI summary.</p>
    <p v-else class="summary-text">{{ aiSummary }}</p>

    <button
      @click="generateAiSummary"
      :disabled="isLoadingSummary || !userProfile || !goals || goals.length === 0"
      class="regenerate-button">
      {{ isLoadingSummary ? 'Generating...' : 'Regenerate Insights' }}
    </button>
  </div>
</template>

<script>
export default {
  name: 'AiSummary',
  props: {
    goals: { type: Array, default: () => [] },
    userProfile: { type: Object, default: null },
  },
  data() {
    return {
      aiSummary: '',
      isLoadingSummary: false,
      aiSummaryError: null,
    };
  },
  computed: {
    monthlySavings() {
      if (!this.userProfile) return 0;
      return (this.userProfile.monthlyIncome || 0) - (this.userProfile.monthlyExpenditure || 0);
    },
    savingsRate() {
      if (!this.userProfile || !this.userProfile.monthlyIncome) return 0;
      const rate = (this.monthlySavings / this.userProfile.monthlyIncome) * 100;
      return isFinite(rate) ? Math.round(rate) : 0;
    },
    totalMonthlyContribution() {
      if (!this.goals || this.goals.length === 0) return 0;
      return this.goals.reduce(
        (sum, g) => sum + (g.status === 'active' ? (g.monthlyContribution || 0) : 0),
        0
      );
    },
    netMonthlySavings() {
      return this.monthlySavings - this.totalMonthlyContribution;
    },
  },
  methods: {
    async generateAiSummary() {
      if (
        !this.userProfile ||
        typeof this.userProfile.monthlyIncome !== 'number' ||
        typeof this.userProfile.monthlyExpenditure !== 'number'
      ) {
        this.aiSummaryError = 'Your profile data (income/expenses) is incomplete.';
        return;
      }
      if (!this.goals || this.goals.length === 0) {
        this.aiSummaryError = 'You need at least one goal to generate a summary.';
        return;
      }

      this.isLoadingSummary = true;
      this.aiSummaryError = null;
      this.aiSummary = '';

      const apiKey = import.meta.env.VITE_GEMINI_API_KEY || '';
      if (!apiKey && typeof __app_id === 'undefined') {
        this.aiSummaryError = 'API Key configuration error.';
        this.isLoadingSummary = false;
        return;
      }

      const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-09-2025:generateContent?key=${apiKey}`;

      const simplifiedGoals = this.goals.map((g) => ({
        title: g.title,
        targetAmount: g.targetAmount,
        monthlyContribution: g.monthlyContribution,
        targetYear: g.targetDate instanceof Date ? g.targetDate.getFullYear() : 'N/A',
        status: g.status,
      }));

      const prompt = `
        Analyze the financial situation for a HeyGold app user and provide a concise (2–3 sentences),
        encouraging, and actionable summary.

        User Profile:
        - Monthly Income: $${this.userProfile.monthlyIncome.toLocaleString()}
        - Monthly Expenses: $${this.userProfile.monthlyExpenditure.toLocaleString()}
        - Monthly Savings (Income - Expenses): $${this.monthlySavings.toLocaleString()}
        - Savings Rate: ${this.savingsRate}%
        - Monthly Amount Allocated to Goals: $${this.totalMonthlyContribution.toLocaleString()}
        - Remaining Available Savings: $${this.netMonthlySavings.toLocaleString()}

        User Goals (${this.goals.length} total):
        ${JSON.stringify(simplifiedGoals, null, 2)}

        Focus: 1) positive observation 2) progress/timeframe hint 3) single clear recommendation.
        Generate the summary directly, no prefaces.
      `;

      const payload = { contents: [{ parts: [{ text: prompt }] }] };

      try {
        let response;
        let attempts = 0;
        let delay = 1000;

        while (attempts < 5) {
          response = await fetch(apiUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
          });
          if (response.ok) break;
          if (response.status === 429 || response.status >= 500) {
            await new Promise((r) => setTimeout(r, delay));
            delay *= 2;
            attempts++;
          } else {
            throw new Error(`API Error: ${response.status} ${response.statusText}`);
          }
        }
        if (!response.ok) throw new Error(`API failed after retries: ${response.status}`);

        const result = await response.json();
        const candidate = result.candidates?.[0];
        const text = candidate?.content?.parts?.[0]?.text;
        if (candidate?.finishReason === 'SAFETY') {
          this.aiSummaryError = 'Response blocked for safety reasons.';
        } else if (text) {
          this.aiSummary = text.trim();
        } else {
          const reason = result.promptFeedback?.blockReason;
          this.aiSummaryError = reason ? `Could not generate summary. Reason: ${reason}` : 'Unexpected response format.';
        }
      } catch (e) {
        this.aiSummaryError = `Error: ${e.message}.`;
        this.aiSummary = 'Could not generate insights at this time.';
      } finally {
        this.isLoadingSummary = false;
      }
    },
  },
  mounted() {
    if (this.userProfile && this.goals && this.goals.length > 0) {
      this.generateAiSummary();
    }
  },
  watch: {
    userProfile(newVal, oldVal) {
      if (newVal && !oldVal && this.goals && this.goals.length > 0 && !this.aiSummary && !this.aiSummaryError) {
        this.generateAiSummary();
      }
    },
    goals(newVal, oldVal) {
      if (
        newVal &&
        newVal.length > 0 &&
        oldVal &&
        oldVal.length === 0 &&
        this.userProfile &&
        !this.aiSummary &&
        !this.aiSummaryError
      ) {
        this.generateAiSummary();
      }
    },
  },
};
</script>

<style scoped>
.ai-summary-container {
  background-color: #1E1E1E;
  color: #E0E0E0;
  display: flex;
  flex-direction: column;
}

.summary-header {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 12px;
  padding-bottom: 12px;
  border-bottom: 1px solid #2a2a2a;
}

.header-icon {
  font-size: 1.5rem;
  color: #4A6CFD;
}

.summary-header h4 {
  margin: 0;
  color: #FFFFFF;
  font-size: 1.1rem;
  font-weight: 600;
}

.loading-summary,
.error-summary,
.summary-text,
.info-text {
  font-size: 0.98rem;
  color: #C0C0C0;
  line-height: 1.58;
  margin: 6px 0 18px;
  min-height: 3.25em;
}

.info-text { color: #8b8b8b; font-style: italic; }
.loading-summary::before { content: '⏳ '; }
.error-summary { color: #F87171; font-weight: 500; }

.regenerate-button {
  background-color: #2a2a2a;
  color: #A0A0A0;
  border: 1px solid #444;
  padding: 9px 16px;
  border-radius: 6px;
  cursor: pointer;
  font-size: 0.9rem;
  transition: background-color 0.2s, color 0.2s;
  align-self: flex-start;
  margin-top: auto;
}
.regenerate-button:hover:not(:disabled) {
  background-color: #313131;
  color: #FFFFFF;
}
.regenerate-button:disabled { opacity: 0.5; cursor: not-allowed; }
</style>
