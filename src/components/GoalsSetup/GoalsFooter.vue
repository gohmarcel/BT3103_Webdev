<template>
  <div class="goals-footer">
    <div class="add-goal-btn" @click="$emit('add-goal')">
      <span class="icon">+</span> Add Another Goal
    </div>

    <button
        class="complete-setup-btn"
        @click="$emit('complete-setup')"
        :disabled="!canComplete"
    >
        Complete Goal Setup
    </button>

    <div v-if="allocationWarning" class="completion-warning-box yellow">
      <span class="warning-icon">⚠️</span> All goals must have asset allocations that add up to 100%.
    </div>
    <div v-if="remainingSavingsWarning && !allocationWarning" class="completion-warning-box red">
      <span class="warning-icon">🚨</span> Adjust your monthly contributions so the remaining amount is exactly $0.
    </div>
  </div>
</template>

<script>
export default {
  name: 'GoalsFooter',
  props: {
    canComplete: { type: Boolean, default: false },
    allocationWarning: { type: Boolean, default: false },
    remainingSavingsWarning: { type: Boolean, default: false }
  }
}
</script>

<style scoped>
.goals-footer {
  margin-top: 50px;
  text-align: center;
}

.add-goal-btn {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  background-color: #2a2a2a;
  color: #79A8D4;
  border: 1px solid #3a3a3a;
  padding: 12px 20px;
  border-radius: 8px;
  cursor: pointer;
  font-size: 0.95rem;
  font-weight: 600;
  transition: background-color 0.2s;
  margin-bottom: 25px;
}

.add-goal-btn:hover {
  background-color: #3a3a3a;
}

.add-goal-btn .icon {
  font-size: 1.2em;
}

.complete-setup-btn {
  width: 100%;
  padding: 15px;
  background-color: #4A6CFD;
  color: #FFFFFF;
  border: none;
  border-radius: 8px;
  font-size: 1.1rem;
  font-weight: bold;
  cursor: pointer;
  transition: background-color 0.3s, opacity 0.3s;
  }

.complete-setup-btn:hover:not(:disabled) {
  background-color: #3859e0;
}
.complete-setup-btn:disabled {
  background-color: #313131;
  color: #777;
  cursor: not-allowed;
  opacity: 0.7;
}

.completion-warning-box {
  padding: 15px;
  border-radius: 8px;
  margin-top: 20px;
  display: flex;
  align-items: flex-start;
  font-size: 0.9rem;
  line-height: 1.4;
  text-align: left;
}

.warning-icon {
  font-size: 1.2em;
  margin-right: 10px;
  line-height: 1;
}

.completion-warning-box.yellow {
  background-color: #332B1A;
  color: #FBBD24;
  border: 1px solid #4D3D18;
}

.completion-warning-box.red {
  background-color: #331A1A;
  color: #F87171;
  border: 1px solid #4D2121;
  }
</style>