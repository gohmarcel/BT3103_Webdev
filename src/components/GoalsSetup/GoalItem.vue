<template>
  <div class="goal-item">
    <div class="goal-header-row">
        <h4 class="goal-title-display">{{ internalGoal.goalTitle || 'New Goal' }}</h4>
        <button class="remove-goal-btn" @click="$emit('remove-goal', internalGoal.id)">X Remove Goal</button>
    </div>

    <div class="form-row">
      <div class="input-group">
        <label :for="'goalTitle-' + goalData.id">Goal Title</label>
        <input type="text" v-model="internalGoal.goalTitle" :id="'goalTitle-' + goalData.id" placeholder="e.g., Vacation Fund">
      </div>
      <div class="input-group">
        <label :for="'category-' + goalData.id">Category</label>
        <select v-model="internalGoal.category" :id="'category-' + goalData.id">
          <option v-for="cat in categories" :key="cat" :value="cat">{{ cat }}</option>
        </select>
      </div>
    </div>
    <div class="form-row">
      <div class="input-group">
        <label :for="'targetAmount-' + goalData.id">Target Amount</label>
        <input type="number" v-model.number="internalGoal.targetAmount" :id="'targetAmount-' + goalData.id" placeholder="10000">
      </div>
      <div class="input-group">
        <label :for="'currentAmount-' + goalData.id">Current Amount</label>
        <input type="number" v-model.number="internalGoal.currentAmount" :id="'currentAmount-' + goalData.id" placeholder="0">
      </div>
    </div>
    <div class="form-row">
      <div class="input-group">
        <label :for="'monthlyContribution-' + goalData.id">Monthly Contribution</label>
        <input type="number" v-model.number="internalGoal.monthlyContribution" :id="'monthlyContribution-' + goalData.id" placeholder="100">
      </div>
      <div class="input-group">
        <label :for="'targetYear-' + goalData.id">Target Year</label>
        <input
          type="number"
          v-model.number="internalGoal.targetYear"
          :id="'targetYear-' + goalData.id"
          :min="currentYear + 1"
          max="2100"
          placeholder="e.g., 2030"
          @blur="validateYear"
          @input="validateYear"
        > <p v-if="targetYearError" class="error-message">{{ targetYearError }}</p>
      </div>
      </div>

    <h4 class="section-title">Investment Asset Allocation</h4>
    <div class="allocation-grid">
      <div class="allocation-item">
        <div class="allocation-title-and-badge">
            <span>High-Yield Savings Account</span>
            <span class="badge low">LOW RISK</span>
        </div>
        <p class="description">Singapore bank deposits, highly liquid</p>
        <p class="expected-return">Expected return: 3%</p>
        <div class="allocation-input">
          <input type="number" v-model.number="internalGoal.allocations.highYieldSavings" min="0" max="100"><span>%</span>
        </div>
      </div>
      <div class="allocation-item">
        <div class="allocation-title-and-badge">
            <span>Singapore Government Securities</span>
            <span class="badge low">LOW RISK</span>
        </div>
        <p class="description">Government bonds and treasury bills</p>
        <p class="expected-return">Expected return: 3%</p>
        <div class="allocation-input">
          <input type="number" v-model.number="internalGoal.allocations.sgGovSecurities" min="0" max="100"><span>%</span>
        </div>
      </div>
      <div class="allocation-item">
        <div class="allocation-title-and-badge">
            <span>Index Funds/ETFs</span>
            <span class="badge medium">MEDIUM RISK</span>
        </div>
        <p class="description">Diversified funds (STI, global)</p>
        <p class="expected-return">Expected return: 8.5%</p>
        <div class="allocation-input">
          <input type="number" v-model.number="internalGoal.allocations.indexFundsETFs" min="0" max="100"><span>%</span>
        </div>
      </div>
      <div class="allocation-item">
        <div class="allocation-title-and-badge">
            <span>REITs</span>
            <span class="badge medium">MEDIUM RISK</span>
        </div>
        <p class="description">Singapore Real Estate Investment Trusts</p>
        <p class="expected-return">Expected return: 5.8%</p>
        <div class="allocation-input">
          <input type="number" v-model.number="internalGoal.allocations.reits" min="0" max="100"><span>%</span>
        </div>
      </div>
    </div>

    <div class="total-allocation">
      <span>Total Allocation:</span>
      <span :class="{'allocation-error': totalAllocation !== 100}">{{ totalAllocation }}%</span>
    </div>

    <div class="recommendation-box">
        <div class="recommendation-content">
            <div class="recommendation-icon">💡</div>
            <p>
                <strong>Recommendation for {{ internalGoal.category }} goals:</strong><br>
                {{ getRecommendationText(internalGoal.category) }}
            </p>
        </div>
        <button class="apply-recommendation-btn" @click="applyRecommendation">Apply Recommendation</button>
    </div>

    <div v-if="totalAllocation !== 100" class="allocation-warning-box">
      <span class="warning-icon">⚠️</span> Asset allocation must add up to 100%. Currently at {{ totalAllocation }}%.
    </div>

    <div class="goal-progress" v-if="internalGoal.targetAmount > 0">
        <span>{{ internalGoal.goalTitle || 'Goal' }}:</span>
        <span class="progress-amount">${{ internalGoal.currentAmount?.toLocaleString() || 0 }} / ${{ internalGoal.targetAmount?.toLocaleString() || 0 }}</span>
    </div>

  </div>
</template>

<script>
export default {
  name: 'GoalItem',
  props: {
    goalData: { type: Object, required: true },
    goalIndex: { type: Number, required: true }
  },
  data() {
    return {
      internalGoal: this.createInternalGoalState(this.goalData),
      categories: ['Retirement', 'Travel', 'Education', 'Housing', 'Emergency Fund', 'Car', 'Investment', 'Other'],
      
      currentYear: new Date().getFullYear(),
      targetYearError: '',
      
      isUpdatingFromProp: false,

      recommendations: {
          Retirement: { text: "60% Index Funds/ETFs, 40% REITs. Long-term goals can handle volatility for higher returns.", alloc: { hy: 0, sg: 0, etf: 60, reit: 40 } },
          Travel: { text: "50% High-Yield Savings, 50% SG Securities. Short-term goals prioritize capital preservation.", alloc: { hy: 50, sg: 50, etf: 0, reit: 0 } },
          Education: { text: "40% High-Yield Savings, 40% SG Securities, 20% Index Funds/ETFs. Medium-term goals need a balance of safety and growth.", alloc: { hy: 40, sg: 40, etf: 20, reit: 0 } },
          Housing: { text: "20% High-Yield Savings, 30% SG Securities, 30% Index Funds/ETFs, 20% REITs. Long-term, large goals benefit from diversification.", alloc: { hy: 20, sg: 30, etf: 30, reit: 20 } },
          'Emergency Fund': { text: "100% High-Yield Savings Account. Emergency funds must be safe and easily accessible.", alloc: { hy: 100, sg: 0, etf: 0, reit: 0 } },
          Car: { text: "30% High-Yield Savings, 50% SG Securities, 20% Index Funds/ETFs. Medium-term purchases need high liquidity and safety but can tolerate a small amount of growth assets.", alloc: { hy: 30, sg: 50, etf: 20, reit: 0 } },
          Investment: { text: "70% Index Funds/ETFs, 30% REITs. Aggressive, long-term growth goals should maximize exposure to diversified equities and real estate for higher expected returns.", alloc: { hy: 0, sg: 0, etf: 70, reit: 30 } },
          Other: { text: "Default: 70% High-Yield Savings, 30% SG Securities. Adjust based on the specific goal's timeframe and risk tolerance.", alloc: { hy: 70, sg: 30, etf: 0, reit: 0 } }
      }
    };
  },
  computed: {
    totalAllocation() {
      const alloc = this.internalGoal.allocations || {};
      return (
        parseInt(alloc.highYieldSavings || 0) +
        parseInt(alloc.sgGovSecurities || 0) +
        parseInt(alloc.indexFundsETFs || 0) +
        parseInt(alloc.reits || 0)
      );
    },
  },
  watch: {
    goalData: {
      deep: true,
      handler(newVal) {
        if (JSON.stringify(newVal) !== JSON.stringify(this.internalGoal)) {
            this.isUpdatingFromProp = true;
            this.internalGoal = this.createInternalGoalState(newVal);
            this.$nextTick(() => {
                this.isUpdatingFromProp = false;
            });
        }
      }
    },

    internalGoal: {
      deep: true,
      handler() {
        if (!this.isUpdatingFromProp) {
            this.emitUpdate();
        }
      }
    }
  },
  mounted() {
    this.validateYear();
    this.emitUpdate();
  },
  methods: {
    createInternalGoalState(goalData) {
      return {
        ...goalData,
        allocations: goalData.allocations || { highYieldSavings: 0, sgGovSecurities: 0, indexFundsETFs: 0, reits: 0 }
      };
    },

    validateYear() {
      const year = this.internalGoal.targetYear;
      let error = '';
      if (!year || year === 0) {
        error = 'Target year is required.';
      } else if (year <= this.currentYear) {
        error = `Year must be after ${this.currentYear}.`;
      } else if (year > 2100) {
        error = 'Year must be 2100 or earlier.';
      }
      this.targetYearError = error;
      return !error;
    },

    emitUpdate() {
      const isValidYear = this.validateYear();
      const isValidAllocation = this.totalAllocation === 100;
      
      this.$emit('update-goal', {
        ...this.internalGoal,
        isValidAllocation: isValidAllocation,
        isValidYear: isValidYear
      });
    },

    getRecommendationText(category) {
        return this.recommendations[category]?.text || this.recommendations['Other'].text;
    },

    applyRecommendation() {
        const category = this.internalGoal.category;
        const recommendedAlloc = this.recommendations[category]?.alloc || this.recommendations['Other'].alloc;

        if (!this.internalGoal.allocations) { this.internalGoal.allocations = {}; }

        this.internalGoal.allocations.highYieldSavings = recommendedAlloc.hy;
        this.internalGoal.allocations.sgGovSecurities = recommendedAlloc.sg;
        this.internalGoal.allocations.indexFundsETFs = recommendedAlloc.etf;
        this.internalGoal.allocations.reits = recommendedAlloc.reit;

        console.log(`Applied recommendation for ${category}.`);
    }
  }
};
</script>

<style scoped>
.goal-item {
  background-color: #1E1E1E;
  border-radius: 8px;
  padding: 20px;
  color: #E0E0E0;
  border: 1px solid #2a2a2a;
  margin-bottom: 20px;
}

.goal-header-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
  padding-bottom: 15px;
  border-bottom: 1px solid #2a2a2a;
}

.goal-title-display {
  font-size: 1.3rem;
  font-weight: 600;
  color: #FFFFFF;
}

.remove-goal-btn {
  background-color: #331A1A;
  color: #F87171;
  border: 1px solid #4D2121;
  padding: 8px 12px;
  border-radius: 6px;
  cursor: pointer;
  font-size: 0.8rem;
  font-weight: 500;
  transition: all 0.2s;
  white-space: nowrap;
}

.remove-goal-btn:hover {
  background-color: #4D2121;
  color: #FFFFFF;
}

.form-row {
  display: grid;
  grid-template-columns: 1fr;
  gap: 20px;
  margin-bottom: 20px;
}
.input-group {
  text-align: left;
}

.input-group label {
  display: block;
  margin-bottom: 8px;
  font-size: 0.9rem;
  font-weight: 700;
  color: #E0E0E0;
}

.input-group input, .input-group select {
  width: 100%;
  padding: 10px 12px;
  background-color: #2a2a2a;
  border: 1px solid #444;
  border-radius: 6px;
  color: #E0E0E0;
  font-size: 0.95rem;
  box-sizing: border-box;
}

.input-group input::placeholder {
  color: #777;
}
.input-group select {
  appearance: none;
  -webkit-appearance: none;
  -moz-appearance: none;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='24' height='24' viewBox='0 0 24 24' fill='none' stroke='%23A0A0A0' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='6 9 12 15 18 9'%3E%3C/polyline%3E%3C/svg%3E");
  background-repeat: no-repeat;
  background-position: right 10px center;
  background-size: 18px; padding-right: 30px;
}

.section-title {
  font-size: 1.15rem;
  font-weight: 600;
  color: #FFFFFF;
  margin-top: 30px;
  margin-bottom: 20px;
  padding-bottom: 10px;
  border-bottom: 1px solid #2a2a2a;
}

.allocation-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 20px;
  margin-bottom: 30px;
}

.allocation-item {
  background-color: #1a1a1a;
  border: 1px solid #2a2a2a;
  border-radius: 8px;
  padding: 15px;
  display: flex;
  flex-direction: column;
  gap: 5px;
  position: relative; }

.allocation-title-and-badge {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-bottom: 5px;
    flex-wrap: wrap;
}

.allocation-item span:first-child {
    font-weight: 600;
    color: #FFFFFF;
    flex-grow: 1;
    flex-shrink: 1;
    min-width: 0;
    word-break: break-word;
}

.badge {
    font-size: 0.7rem;
    padding: 4px 8px;
    border-radius: 12px;
    font-weight: bold;
    text-transform: uppercase;
    line-height: 1;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    height: 20px;
}
.badge.low {
    background-color: #1a3a2a;
    color: #4ADE80;
}
.badge.medium {
    background-color: #3a3a1a;
    color: #FBBF24;
}
.badge.high {
    background-color: #3a1a1a;
    color: #F87171;
}
.description {
  font-size: 0.8rem;
  color: #A0A0A0;
  margin-top: 5px;
}

.expected-return {
  font-size: 0.85rem;
  color: #777;
  margin-top: auto;
  padding-top: 5px;
}

.allocation-input {
  display: flex;
  align-items: center;
  margin-top: 10px;
}

.allocation-input input {
  width: 80px;
  padding: 8px;
  background-color: #2a2a2a;
  border: 1px solid #444;
  border-radius: 6px;
  color: #E0E0E0;
  font-size: 0.9rem;
  text-align: right;
  margin-right: 5px;
}

.allocation-input span {
  font-weight: bold;
  color: #A0A0A0;
}

.total-allocation {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 1.1rem;
  font-weight: 600;
  padding: 15px 0;
  border-top: 1px solid #2a2a2a;
  margin-top: 10px;
}

.total-allocation .allocation-error {
  color: #FF5252;
}

.recommendation-box {
  background-color: #212B3B;
  color: #4A6CFD;
  padding: 15px;
  border-radius: 8px;
  margin-top: 20px;
  display: flex;
  flex-direction: column;
  gap: 15px;
  font-size: 0.9rem;
  line-height: 1.4;
  border: 1px solid #2B3D5D;
}

.recommendation-content {
  display: flex;
  align-items: flex-start;
  gap: 15px;
}

.recommendation-icon {
  font-size: 1.5em;
  line-height: 1;
  flex-shrink: 0;
}

.recommendation-box p {
  margin: 0;
  color: #A0A0A0;
}

.recommendation-box p strong {
  color: #FFFFFF;
}

.apply-recommendation-btn {
  background-color: #4A6CFD;
  color: #FFFFFF;
  border: none;
  padding: 10px 20px;
  border-radius: 6px;
  cursor: pointer;
  font-size: 0.95rem;
  font-weight: 500;
  white-space: nowrap;
  transition: background-color 0.3s;
  align-self: stretch;
  text-align: center;
}

.apply-recommendation-btn:hover {
  background-color: #4A6CFD;
}
.allocation-warning-box {
  background-color: #332B1A;
  color: #D4AF37;
  padding: 15px;
  border-radius: 8px;
  margin-top: 20px;
  display: flex;
  align-items: flex-start;
  font-size: 0.9rem;
  line-height: 1.4;
  border: 1px solid #4D3D18;
}

.warning-icon {
  font-size: 1.2em;
  margin-right: 10px;
  line-height: 1;
}

.goal-progress {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 30px;
  font-size: 1rem;
  font-weight: 500;
  color: #A0A0A0;
  padding-top: 15px;
  border-top: 1px dashed #2a2a2a;
}

.goal-progress .progress-amount {
  font-weight: bold;
  color: #79a8d4;
}

.error-message {
  color: #F87171;
  font-size: 0.8rem;
  margin-top: 5px;
}

@media (min-width: 768px) {
  .form-row {
    grid-template-columns: 1fr 1fr;
  }

  .allocation-grid {
    grid-template-columns: 1fr 1fr;
  }

  .apply-recommendation-btn {
    align-self: flex-end;
  }

  .allocation-item span:first-child {
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
  }

  .allocation-title-and-badge {
    flex-wrap: nowrap;
  }
}

@media (min-width: 992px) {
    .goal-item {
        padding: 25px;
    }
}
</style>