<template>
  <div class="goals-overview-container">
    <div class="header">
      <h3>Goals Overview</h3>
      <p class="subtitle">Track your progress and see which goals need attention</p>
    </div>

    <div class="active-goals-list">
      <h4>Active Goals ({{ activeGoals.length }})</h4>
      <div v-if="activeGoals.length === 0" class="no-goals-message">
        <p>You haven't added any goals yet!</p>
        <p>Start by creating your first financial goal.</p>
        <router-link to="/goalsetup" class="add-goal-link">Add Your First Goal</router-link>
      </div>

      <div v-else>
        <div v-for="goal in activeGoals" :key="goal.id" class="overview-goal-card">
          <div class="card-header">
            <span class="goal-icon">{{ getCategoryIcon(goal.category) }}</span>
            <h5 class="goal-title">{{ goal.title }}</h5>
            <span :class="['status-badge', normalizeStatus(getGoalStatus(goal))]">
              {{ getGoalStatus(goal) }}
            </span>
          </div>
          <div class="card-body">
            <div class="progress-bar-wrapper">
              <div class="progress-bar" :style="{ width: getProgressPercentage(goal) + '%' }"></div>
            </div>
            <span class="progress-text">{{ getProgressPercentage(goal) }}%</span>
          </div>
          <div class="card-footer">
            <div class="footer-item">
              <span class="icon"> Target Year:</span>
              <span>{{ extractTargetYear(goal.targetDate)  }} (Dec 31)</span>
            </div>
            <div class="footer-item">
                <span class="icon">💸</span>
                <span>${{ goal.monthlyContribution?.toLocaleString() || 0 }}/month</span>
            </div>
          </div>
          <div class="onTrack" v-if="getGoalStatus(goal) === 'On Track'">
              <span class="icon">✅</span>
              <span class="completion-date-text">
                  Estimated date of completion: {{ calculateEstimatedCompletionDate(goal) }}
              </span>
          </div>
          <div class="needs-attention" v-if="getGoalStatus(goal) === 'At Risk' || getGoalStatus(goal) === 'Challenging'">
                <span class="warning-icon">⚠️</span>
                <span>Need ${{ calculateRemainingMonthly(goal).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) }} /month</span>
                <span>To reach target by Dec 31, {{ extractTargetYear(goal.targetDate) }}</span>
          </div>
        </div>
      </div>
    </div>

    <div v-if="completedGoals.length > 0" class="completed-goals-section">
        <h4 class="completed-header">Completed Goals ({{ completedGoals.length }})</h4>
        
        <div v-for="goal in completedGoals" :key="goal.id" class="overview-goal-card completed-card">
            <div class="card-header">
                <span class="goal-icon completed-icon">{{ getCategoryIcon(goal.category) }}</span>
                <h5 class="goal-title completed-title">{{ goal.title }}</h5>
                <span class="status-badge Completed">Completed</span>
            </div>
            <div class="card-body">
                <div class="progress-bar-wrapper">
                    <div class="progress-bar completed-bar" style="width: 100%"></div>
                </div>
                <span class="progress-text">100%</span>
            </div>
            <div class="card-footer completed-footer">
                <div class="footer-item">
                    <span class="icon">🎉</span>
                    <span>Target Reached!</span>
                </div>
                <div class="footer-item">
                    <span class="icon">💸</span>
                    <span>${{ goal.monthlyContribution?.toLocaleString() || 0 }}/month</span>
                </div>
            </div>
        </div>
    </div>

    <div v-else-if="activeGoals.length > 0" class="no-completed-goals">
        <span class="trophy-icon">🏆</span>
        <p>No Completed Goals Yet</p>
        <p>Keep tracking your progress to see your achievements here!</p>
    </div>
  </div>
</template>

<script>
export default {
  name: 'GoalsOverview',
  props: {
    goals: {
      type: Array,
      default: () => []
    }
  },

  computed: {
    activeGoals() {
        return this.goals.filter(goal => (goal.currentValue || 0) < (goal.targetAmount || 0));
    },
    completedGoals() {
      return this.goals.filter(goal => (goal.currentValue || 0) >= (goal.targetAmount || 0));
    }
  },

  methods: {
    normalizeStatus(status) {
      return status.replace(/\s+/g, '');
    },
    extractTargetYear(timestamp) {
        if (timestamp && typeof timestamp.toDate === 'function') {
            return timestamp.toDate().getFullYear();
        }
        return new Date().getFullYear();
    },

    getProgressPercentage(goal) {
      if (!goal.targetAmount || goal.targetAmount === 0) return 0;
      const progress = ((goal.currentValue || 0) / goal.targetAmount) * 100;
      const result = Math.min(100, Math.round(progress));
      return result
    },
    
    getGoalStatus(goal) {
      if ((goal.currentValue || 0) >= (goal.targetAmount || 0)) {
        return 'Completed'; 
      }
      const targetYear = this.extractTargetYear(goal.targetDate);
      
      const yearsRemaining = targetYear - new Date().getFullYear();
      
      if (yearsRemaining < 0 && (goal.currentValue || 0) < (goal.targetAmount || 0)) {
        return 'Overdue';
      }
      
      const neededPerMonth = this.calculateRemainingMonthly(goal);
      const monthlyContribution = goal.monthlyContribution || 0;

      if (neededPerMonth > (monthlyContribution * 1.5) && neededPerMonth > 0) { 
          return 'At Risk';
      } else if (neededPerMonth > monthlyContribution && neededPerMonth > 0) {
          return 'Challenging';
      }
      return 'On Track';
    },

    getCategoryIcon(category) {
      const icons = {
        'Retirement': '👵',
        'Travel': '✈️',
        'Education': '🎓',
        'Housing': '🏡',
        'Emergency Fund': '🚑',
        'Car': '🚗',
        'Investment': '📈',
        'Other': '🎯'
      };
      return icons[category] || '🎯';
    },

    calculateRemainingMonthly(goal) {
        const currentAmount = goal.currentValue || 0;
        const targetAmount = goal.targetAmount || 0;

        const targetYear = this.extractTargetYear(goal.targetDate);
        
        if (targetAmount <= currentAmount) return 0;

        const now = new Date();

        const targetDate = new Date(targetYear, 11, 31); 
        
        let monthsRemaining = (targetDate.getFullYear() - now.getFullYear()) * 12;
        monthsRemaining += targetDate.getMonth() - now.getMonth(); 

        if (targetDate.getDate() > now.getDate()) {
            monthsRemaining += 1; 
        }

        monthsRemaining = Math.max(1, monthsRemaining); 

        console.log(`[Calc] Goal: ${goal.title}, Months Left: ${monthsRemaining}, Needed: ${targetAmount - currentAmount}`);
        
        const amountNeeded = targetAmount - currentAmount;
        return amountNeeded / monthsRemaining;
    },
    calculateEstimatedCompletionDate(goal) {
        const currentAmount = goal.currentValue || 0;
        const targetAmount = goal.targetAmount || 0;
        const monthlyContribution = goal.monthlyContribution || 0;
        
        if (targetAmount <= currentAmount || monthlyContribution <= 0) {

            return 'N/A';
        }

        const remainingAmount = targetAmount - currentAmount;

        const monthsRequired = Math.ceil(remainingAmount / monthlyContribution);
        
        const currentDate = new Date();

        currentDate.setMonth(currentDate.getMonth() + monthsRequired);

        const options = { year: 'numeric', month: 'short' };
        return currentDate.toLocaleDateString('en-US', options);
    }
  }
}
</script>

<style scoped>

.header {
    margin-bottom: 25px;
    border-bottom: 1px solid #2a2a2a;
    padding-bottom: 15px;
}

.header h3 {
    font-size: 1.4rem;
    font-weight: 600;
    color: #FFFFFF;
    margin: 0;
    margin-bottom: 5px;
}

.header .subtitle {
    font-size: 0.85rem;
    color: #A0A0A0;
    margin: 0;
}

.active-goals-list h4 {
    font-size: 1.1rem;
    font-weight: 600;
    color: #FFFFFF;
    margin-bottom: 20px;
}

.no-goals-message {
    text-align: center;
    padding: 30px;
    background-color: #2a2a2a;
    border-radius: 8px;
    margin-bottom: 30px;
    color: #A0A0A0;
}

.no-goals-message p {
    margin-bottom: 10px;
}

.add-goal-link {
    display: inline-block;
    background-color: #4A6CFD;
    color: #FFFFFF;
    padding: 10px 20px;
    border-radius: 6px;
    text-decoration: none;
    font-weight: 500;
    margin-top: 15px;
    transition: background-color 0.3s;
}

.add-goal-link:hover {
    background-color: #3859e0;
}

.overview-goal-card {
  background-color: #1a1a1a;
  border: 1px solid #2a2a2a;
  border-radius: 8px;
  padding: 18px 20px;
  margin-bottom: 15px;
}

.card-header {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 10px;
}

.goal-icon {
  font-size: 1.5em;
  line-height: 1;
}

.goal-title {
  font-size: 1.15rem;
  font-weight: 600;
  color: #FFFFFF;
  margin: 0;
  flex-grow: 1;
}

.status-badge {
  padding: 4px 10px;
  border-radius: 4px;
  font-size: 0.8em;
  font-weight: 500;
  white-space: nowrap;
  border-width: 1px;
  border-style: solid;
  padding: 4px 8px;
}

.status-badge.OnTrack {
  background-color: rgba(34, 197, 94, 0.15);
  color: #4ADE80;
  border-color: #4ADE80;
}

.status-badge.Challenging {
  background-color: rgba(251, 191, 36, 0.15);
  color: #FBBF24;
  border-color: #FBBF24;
}

.status-badge.AtRisk, .status-badge.Overdue {
  background-color: rgba(239, 68, 68, 0.15);
  color: #F87171;
  border-color: #F87171;
}

.status-badge.Completed {
    background-color: #1A2A33;
    color: #4A6CFD;
    border-color: #4A6CFD;
}

.card-body {
  display: flex;
  align-items: center;
  gap: 15px;
  margin-bottom: 15px;
}

.progress-bar-wrapper {
  flex-grow: 1;
  height: 8px;
  background-color: #2a2a2a;
  border-radius: 4px;
  overflow: hidden;
  position: relative;
}

.progress-bar {
  position: absolute;
  height: 100%;
  background-color: #4A6CFD;
  border-radius: 4px;
  transition: width 0.5s ease-out;
  min-width: 0;
}

.progress-text {
  font-size: 0.9em;
  font-weight: 500;
  color: #A0A0A0;
}

.card-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 0.85em;
  color: #A0A0A0;
  border-top: 1px dashed #2a2a2a;
  padding-top: 12px;
}

.footer-item {
    display: flex;
    align-items: center;
    gap: 5px;
}
.footer-item .icon {
    font-size: 1.1em;
}

.needs-attention {
    background-color: #2a2010;
    color: #FBBF24;
    padding: 10px 15px;
    border-radius: 6px;
    margin-top: 15px;
    font-size: 0.85rem;
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-items: center;
    border: 1px solid #4D3D18;
}

.onTrack {
    background-color: #172a10;
    color: #4ADE80;
    padding: 10px 15px;
    border-radius: 6px;
    margin-top: 15px;
    font-size: 0.85rem;
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-items: center;
    border: 1px solid #1c8a1c;
}

.warning-icon {
    font-size: 1.1em;
    line-height: 1;
}


.no-completed-goals {
    text-align: center;
    padding: 40px 20px;
    margin-top: 30px;
    background-color: #1a1a1a;
    border-radius: 8px;
    border: 1px solid #2a2a2a;
}

.trophy-icon {
    font-size: 3em;
    margin-bottom: 15px;
    display: block;
}

.no-completed-goals p {
    color: #A0A0A0;
    margin: 5px 0;
}

.completed-goals-section {
    margin-top: 30px;
}

.completed-header {
    font-size: 1.1rem;
    font-weight: 600;
    color: #FFFFFF;
    margin-bottom: 20px;
    border-top: 1px solid #2a2a2a;
    padding-top: 20px;
}

.completed-card {
    background-color: #1a1a1a;
    border-color: #2a2a2a;
    opacity: 0.8;
}

.completed-card .goal-title {
    color: #A0A0A0;
}

.completed-icon {
    opacity: 0.6;
}

.completed-bar {
    background-color: #4A6CFD
}

.completed-footer {
    color: #4A6CFD
}

.no-completed-goals {
    text-align: center;
    padding: 40px 20px;
    margin-top: 30px;
    background-color: #1a1a1a;
    border-radius: 8px;
    border: 1px solid #2a2a2a;
    color: #A0A0A0;
}
</style>