<template>
  <div class="monthly-summary">
    <h3>Monthly Budget Summary</h3>
    <div class="summary-details">
      <div>
        <span>Monthly Savings Available:</span>
        <span class="value">${{ monthlySavingsAvailable.toLocaleString() }}</span>
      </div>
      <div>
        <span>Total Goal Contributions:</span>
        <span :class="['value', { 'exceeded-value': showExceededWarning }]">
          ${{ totalGoalContributions.toLocaleString() }}
        </span>
      </div>
      <div class="remaining">
        <span>Remaining:</span>
        <span :class="['value', { 'non-zero-remaining': remainingSavings !== 0 }]">
            ${{ remainingSavings.toLocaleString() }}
        </span>
      </div>
    </div>
    <div v-if="showSavingsWarning && remainingSavings !== 0" class="warning-box yellow">
      <span class="warning-icon">⚠️</span> You have ${{ remainingSavings.toLocaleString() }} unused savings. Adjust contributions to reach $0 remaining.
    </div>
    <div v-if="showExceededWarning" class="warning-box red">
        <span class="warning-icon">🚨</span> Total contributions exceed monthly savings available! Reduce contributions by ${{ (totalGoalContributions - monthlySavingsAvailable).toLocaleString() }}.
    </div>
  </div>
</template>

<script>
export default {
  name: 'MonthlyBudgetSummary',
  props: {
    monthlySavingsAvailable: { type: Number, required: true },
    totalGoalContributions: { type: Number, required: true },
    remainingSavings: { type: Number, required: true },
    showSavingsWarning: { type: Boolean, default: false },
    showExceededWarning: { type: Boolean, default: false },
    showZeroRemainingRequiredWarning: { type: Boolean, default: false }
  }
}
</script>

<style scoped>
.monthly-summary {
  background-color: #1E1E1E;
  border-radius: 8px;
  padding: 25px;
  margin-bottom: 30px;
  color: #E0E0E0;
}

h3 {
  font-size: 1.25rem;
  font-weight: 600;
  margin-bottom: 15px;
  color: #FFFFFF;
}

.summary-details > div {
  display: flex;
  justify-content: space-between;
  padding: 8px 0;
  border-bottom: 1px solid #2a2a2a;
  font-size: 0.95rem;
}

.summary-details > div:last-of-type {
  border-bottom: none;
}

.summary-details .value {
  font-weight: bold;
}

.summary-details .exceeded-value {
  color: #F87171;
}
.summary-details .remaining {
  color: #79a8d4;
  font-size: 1.1rem;
  padding-top: 15px;
  margin-top: 10px;
  border-top: 1px solid #3a3a3a;
}

.summary-details .non-zero-remaining {
  color: #D4AF37;
}

.warning-box {
  padding: 15px;
  border-radius: 8px;
  margin-top: 20px;
  display: flex;
  align-items: flex-start;
  font-size: 0.9rem;
  line-height: 1.4;
}

.warning-icon {
  font-size: 1.2em;
  margin-right: 10px;
  line-height: 1;
}

.warning-box.yellow {
  background-color: #332B1A;
  color: #D4AF37;
  border: 1px solid #4D3D18;
}

.warning-box.red {
  background-color: #331A1A;
  color: #FF5252;
  border: 1px solid #4D2121;
  }
</style>