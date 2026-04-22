<template>
  <div id="profileSetupContainer">
    <div v-if="isLoading" class="loading-overlay">Loading Profile...</div>

    <div class="section">
      <h2 class="title">
        <span class="icon">$</span> Financial Profile Setup
      </h2>
      <p class="subtitle">
        {{ isEditing ? 'Update your financial information below.' : 'Enter your financial information to get started.' }}
      </p>
    </div>

    <div class="form-grid">
      <div class="input-group">
        <label for="income" class="label-heading">
          <span class="icon">📈</span> Monthly Income
        </label>
        <input
          type="number" id="income" min="0" step="0.01"
          v-model.number="profileData.monthlyIncome"
          placeholder="Must be a positive number"
          class="box" @input="handleIncomeChange" :disabled="isLoading"
        />
        </div>

      <div class="input-group">
        <label for="spending" class="label-heading">
          <span class="icon">$</span> Monthly Baseline Spending
        </label>
        <input
          type="number" id="spending" min="0" step="0.01"
          v-model.number="profileData.baselineSpending"
          placeholder="Must be zero or positive"
          class="box" @input="handleSpendingChange" :disabled="isLoading"
        />
        </div>

      <div class="input-group">
        <label for="age-slider" class="label-heading">
          <span class="icon">👥</span> Current Age
        </label>
        <div class="slider-wrapper">
          <input
            type="range" id="age-slider" min="18" max="80" step="1"
            v-model.number="profileData.age" class="range-slider" :disabled="isLoading"
          />
          <div class="slider-value">{{ profileData.age }} years old</div>
        </div>
        <p class="validation-msg">&nbsp;</p> </div>

      <div class="input-group">
        <label for="retirement-slider" class="label-heading">
          <span class="icon">🗓️</span> Desired Retirement Age
        </label>
          <div class="slider-wrapper">
          <input
            type="range" id="retirement-slider" :min="profileData.age" max="80" step="1"
            v-model.number="profileData.retirementAge" class="range-slider" :disabled="isLoading"
          />
          <div class="slider-value">{{ profileData.retirementAge }} years old</div>
        </div>
          <p class="validation-msg">&nbsp;</p> </div>
    </div>

    <div class="save">
      <button
        id="completeButton" type="button" class="bwt primary-button"
        :disabled="isSubmitDisabled || isLoading" @click="handleSubmit"
      >
        {{ isEditing ? 'Review Goals' : 'Next: Set Goals' }}
      </button>
    </div>

    <div v-if="monthlySavings < 0 && !isLoading" class="error-message">
      ⚠️ Your spending exceeds your income. Consider reducing expenses.
    </div>
  </div>
</template>

<script>
import { auth, db } from '@/firebase.js';
import { doc, setDoc, getDoc, serverTimestamp } from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth';

export default {
  name: 'FinancialProfileSetup',
  data() { return { profileData: { monthlyIncome: null, age: 30, baselineSpending: null, retirementAge: 65, }, isLoading: true, isEditing: false, authListenerUnsubscribe: null, originalProfileData: null }; },
  computed: { monthlySavings() { const income = this.profileData.monthlyIncome ?? 0; const spending = this.profileData.baselineSpending ?? 0; return income - spending; }, isSubmitDisabled() { return this.isLoading || this.profileData.monthlyIncome === null || this.profileData.monthlyIncome <= 0 || this.profileData.baselineSpending === null || this.profileData.baselineSpending < 0 || this.monthlySavings < 0; }, hasProfileChanged() { if (!this.originalProfileData) { return this.profileData.monthlyIncome !== 5000 || this.profileData.baselineSpending !== 3000 || this.profileData.age !== 30 || this.profileData.retirementAge !== 65; } return this.profileData.monthlyIncome !== this.originalProfileData.monthlyIncome || this.profileData.baselineSpending !== this.originalProfileData.monthlyExpenditure || this.profileData.age !== this.originalProfileData.age || this.profileData.retirementAge !== this.originalProfileData.retirementAge; } },
  watch: { 'profileData.age'(newAge) { if (this.profileData.retirementAge < newAge) { this.profileData.retirementAge = newAge; } }, 'profileData.retirementAge'(newRetirementAge) { if (newRetirementAge < this.profileData.age) { this.profileData.retirementAge = this.profileData.age; } } },
  created() { this.isLoading = true; this.authListenerUnsubscribe = onAuthStateChanged(auth, (user) => { if (user) { this.fetchUserProfile(user.uid); } else { this.isLoading = false; this.$router.push('/auth'); } }); },
  beforeUnmount() { if (this.authListenerUnsubscribe) { this.authListenerUnsubscribe(); } },
  methods: { async fetchUserProfile(userId) { try { const userDocRef = doc(db, 'users', userId); const docSnap = await getDoc(userDocRef); if (docSnap.exists()) { const d = docSnap.data(); this.isEditing = true; this.originalProfileData = { ...d }; this.profileData.monthlyIncome = d.monthlyIncome ?? 5000; this.profileData.baselineSpending = d.monthlyExpenditure ?? 3000; this.profileData.age = d.age || 30; this.profileData.retirementAge = d.retirementAge || 65; } else { this.isEditing = false; this.profileData.monthlyIncome = 5000; this.profileData.baselineSpending = 3000; this.originalProfileData = null; } } catch (e) { console.error("Err fetching profile:", e); this.isEditing = false; this.profileData.monthlyIncome = 5000; this.profileData.baselineSpending = 3000; this.originalProfileData = null; } finally { this.isLoading = false; } }, handleIncomeChange(e) { if (e.target.value < 0) this.profileData.monthlyIncome = 0; }, handleSpendingChange(e) { if (e.target.value < 0) this.profileData.baselineSpending = 0; }, handleSubmit() { if (this.isSubmitDisabled || this.isLoading) return; const user = auth.currentUser; if (!user) { this.$router.push('/auth'); return; } const profileUpdateData = { monthlyIncome: this.profileData.monthlyIncome, monthlyExpenditure: this.profileData.baselineSpending, age: this.profileData.age, retirementAge: this.profileData.retirementAge, email: user.email, displayName: user.displayName || 'User', }; this.$router.push({ name: 'GoalSetup', state: { profileData: profileUpdateData, profileChanged: this.hasProfileChanged } }); } }
};
</script>

<style scoped>
.loading-overlay {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(30, 30, 30, 0.8);
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.5rem;
  z-index: 10;
  border-radius: 12px;
}

#profileSetupContainer {
  position: relative; 
  max-width: 800px;
  margin: 40px auto;
  padding: 30px;
  background-color: #1E1E1E;
  border-radius: 12px;
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.4);
  color: #E0E0E0;
  border: 1px solid #2a2a2a;
}

.section {
  margin-bottom: 30px;
  text-align: left;
}

.title {
  font-size: 1.8em;
  font-weight: bold;
  margin-bottom: 8px;
  display: flex;
  align-items: center;
  color: #FFFFFF;
}

.subtitle {
  font-size: 1em;
  color: #A0A0E0;
}

.icon {
  font-size: 1.2em;
  margin-right: 10px;
  color: #4A6CFD;
}

.form-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 25px;
  margin-bottom: 30px;
}

.input-group {
  display: flex;
  flex-direction: column;
}

.label-heading {
  font-weight: 500;
  margin-bottom: 8px;
  font-size: 0.95em;
  display: flex;
  align-items: center;
  color: #A0A0A0;
}

.box, .slider-wrapper {
  background-color: #2a2a2a;
  color: #E0E0E0;
  border: 1px solid #444;
  border-radius: 6px;
  box-sizing: border-box;
  width: 100%;
  min-height: 60px;
  display: flex;
  padding: 10px 14px;
}

.box {
  font-size: 1rem;
  align-items: center;
  height: 60px;
}

.slider-wrapper {
  flex-direction: column;
  justify-content: center;
  height: auto;
}

.box:focus, .slider-wrapper:focus-within {
  outline: none;
  border-color: #4A6CFD;
  box-shadow: 0 0 0 2px rgba(74, 108, 253, 0.3);
}

.box:disabled, .range-slider:disabled {
  background-color: #313131;
  color: #777;
  cursor: not-allowed;
  opacity: 0.7;
}

.range-slider:disabled::-webkit-slider-thumb {
  background: #555;
}

.range-slider:disabled::-moz-range-thumb {
  background: #555;
}
.validation-msg {
  font-size: 0.8em;
  color: #777;
  margin-top: 6px;
  height: 1.2em;
}

.range-slider {
  width: 100%;
  -webkit-appearance: none;
  appearance: none;
  height: 6px;
  background: #444;
  border-radius: 3px;
  outline: none;
  cursor: pointer;
  margin: 5px 0;
}

.range-slider::-webkit-slider-thumb {
  -webkit-appearance: none;
  appearance: none;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: #4A6CFD;
  cursor: pointer;
  border: 3px solid #1E1E1E;
  margin-top: -6px;
}

.range-slider::-moz-range-thumb {
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: #4A6CFD;
  cursor: pointer;
  border: 3px solid #1E1E1E;
}

.slider-value {
  text-align: center;
  font-size: 0.9em;
  color: #A0A0A0;
  margin-top: 5px;
}

.save {
  text-align: center;
  margin-top: 10px;
}

.primary-button {
  background-color: #4A6CFD;
  color: white;
  padding: 12px 25px;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  font-weight: bold;
  font-size: 1rem;
  transition: background-color 0.3s, opacity 0.3s;
  width: 100%;
}

.primary-button:hover:not(:disabled) {
  background-color: #4A6CFD;
}

.primary-button:disabled {
  background-color: #313131;
  color: #777;
  cursor: not-allowed;
  opacity: 0.7;
}

.error-message {
  color: #F87171;
  text-align: center;
  font-size: 0.9em;
  margin-top: 20px;
  background-color: rgba(255, 82, 82, 0.1);
  padding: 10px;
  border-radius: 6px;
}
</style>