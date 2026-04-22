<template>
  <div class="dashboard-page-container">
    <!-- Top stat cards -->
    <div class="dashboard-static-section">
      <DashboardStatic :goals="allGoals" :key="refreshKey" />
    </div>

    <!-- Tabs -->
    <div class="tab-controls">
      <button
        :class="['tab-button', { active: activeTab === 'projections' }]"
        @click="activeTab = 'projections'">
        Smart Projections
      </button>
      <button
        :class="['tab-button', { active: activeTab === 'performance' }]"
        @click="activeTab = 'performance'">
        Performance Hub
      </button>
    </div>

    <!-- Projections tab -->
    <div v-if="activeTab === 'projections'" class="projections-section">
      <!-- NEW: AI Financial Insights -->
      <div class="ai-summary-section">
        <AiSummary :goals="allGoals" :userProfile="userProfile" />
      </div>

      <!-- Growth projection -->
      <GoalGrowthProjection :goals="allGoals" />

      <!-- Goals overview -->
      <div class="goals-overview-section">
        <GoalsOverview :goals="allGoals" :key="refreshKey" />
      </div>
    </div>

    <!-- Performance tab -->
    <div v-else-if="activeTab === 'performance'" class="performance-section">
      <PerformanceHub :goals="allGoals" />
    </div>
  </div>
</template>

<script>
import DashboardStatic from '../components/Dashboard/DashboardStatic.vue';
import GoalGrowthProjection from '../components/Dashboard/GoalGrowthProjection.vue';
import GoalsOverview from '../components/Dashboard/GoalsOverview.vue';
import PerformanceHub from '../components/Dashboard/PerformanceHub.vue';
import AiSummary from '../components/Dashboard/AiSummary.vue';

// Firebase
import { auth, db } from '../firebase.js';
import { collection, onSnapshot, query, doc } from 'firebase/firestore';

export default {
  name: 'Dashboard',
  components: {
    DashboardStatic,
    GoalGrowthProjection,
    GoalsOverview,
    PerformanceHub,
    AiSummary,
  },
  data() {
    return {
      allGoals: [],
      userProfile: null, // <-- feeds AiSummary
      activeTab: 'projections',
      refreshKey: 0,
      unsubscribeGoals: null,
      unsubscribeProfile: null,
    };
  },
  methods: {
    fetchGoals() {
      const user = auth.currentUser;
      if (!user) return;

      const q = query(collection(db, 'users', user.uid, 'goals'));
      this.unsubscribeGoals = onSnapshot(
        q,
        (snapshot) => {
          const goalsArray = [];
          snapshot.forEach((docSnap) => {
            goalsArray.push({ id: docSnap.id, ...docSnap.data() });
          });
          this.allGoals = goalsArray;
          this.refreshKey += 1;
          console.log('User-specific goals fetched:', this.allGoals);
        },
        (error) => console.error('Error fetching user-specific goals: ', error)
      );
    },

    fetchUserProfile() {
      const user = auth.currentUser;
      if (!user) return;

      // Assumes the profile fields (monthlyIncome, monthlyExpenditure, etc.) live in users/{uid}
      const userDocRef = doc(db, 'users', user.uid);
      this.unsubscribeProfile = onSnapshot(
        userDocRef,
        (docSnap) => {
          if (docSnap.exists()) {
            this.userProfile = docSnap.data();
          } else {
            this.userProfile = null;
          }
          console.log('User profile fetched:', this.userProfile);
        },
        (error) => console.error('Error fetching user profile: ', error)
      );
    },
  },
  created() {
    auth.onAuthStateChanged((user) => {
      if (user) {
        this.fetchGoals();
        this.fetchUserProfile();
      } else {
        this.allGoals = [];
        this.userProfile = null;
        if (this.unsubscribeGoals) this.unsubscribeGoals();
        if (this.unsubscribeProfile) this.unsubscribeProfile();
      }
    });
  },
  beforeUnmount() {
    if (this.unsubscribeGoals) this.unsubscribeGoals();
    if (this.unsubscribeProfile) this.unsubscribeProfile();
  },
};
</script>

<style scoped>
.dashboard-page-container {
  display: flex;
  flex-direction: column;
  gap: 25px;
  padding: 30px;
  background-color: #121212;
  min-height: calc(100vh - 60px);
  color: #E0E0E0;
}

.dashboard-static-section {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 20px;
  margin-bottom: 20px;
}

.tab-controls {
  display: flex;
  background-color: #1a1a1a;
  border-radius: 8px;
  padding: 5px;
  margin-bottom: 25px;
}

.tab-button {
  flex-grow: 1;
  background-color: transparent;
  border: none;
  color: #A0A0A0;
  padding: 12px 20px;
  font-size: 1.05rem;
  font-weight: 500;
  cursor: pointer;
  border-radius: 6px;
  transition: background-color 0.3s, color 0.3s;
}

.tab-button:hover {
  color: #E0E0E0;
}

.tab-button.active {
  background-color: #313131;
  color: #FFFFFF;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.3);
}

.projections-section,
.goals-overview-section,
.performance-section,
.ai-summary-section {
  background-color: #1E1E1E;
  border-radius: 8px;
  padding: 25px;
  border: 1px solid #2a2a2a;
}

.ai-summary-section {
  margin-bottom: 20px;
}

.goals-overview-section {
  margin-top: 20px;
}

@media (max-width: 768px) {
  .performance-section {
  background-color: #1E1E1E;
  border-radius: 8px;
  padding: 15px;
  border: 1px solid #2a2a2a;
  }
}
</style>
