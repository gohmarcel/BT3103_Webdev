<template>
  <div class="dashboard-container">
    <div v-if="!isLoaded" class="loading-state">
      Loading Dashboard...
    </div>

    <template v-else>
      <div class="stat-card">
        <span class="stat-value">{{ formatCurrency(monthlyContribution) }}</span>
        <span class="stat-label">Monthly Contribution</span>
      </div>

      <div class="stat-card">
        <span class="stat-value">{{ activeGoalsCount }}</span>
        <span class="stat-label">Active Goals</span>
      </div>

      <div class="stat-card">
        <span class="stat-value">{{ formatCurrency(totalTargetValue) }}</span>
        <span class="stat-label">Total Target Value</span>
      </div>

      <div class="stat-card">
        <span class="stat-value" :class="isShortfall ? 'projected-shortfall' : 'projected-excess'">
          <span v-if="isShortfall">-</span>
          <span v-else>+</span>
          {{ formatCurrency(displayProjectionAmount) }}
        </span>
        <span class="stat-label">
          {{ isShortfall ? 'Projected Shortfall' : 'Projected Excess' }}
          (by {{ latestTargetYear }})
        </span>
      </div>
    </template>
  </div>
</template>


<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue';
import { getAuth, onAuthStateChanged } from "firebase/auth";
import { collection, onSnapshot, Unsubscribe, Timestamp } from "firebase/firestore";
import { db } from "@/firebase";

interface AssetClass { id: string; expectedReturn: number; }
interface Goal {
  title?: string;
  targetAmount?: number;
  currentValue?: number; 
  targetDate?: Date | Timestamp;
  monthlyContribution?: number;
  allocation?: {
      highYieldSavings?: number;
      sgGovSecurities?: number;
      indexFundsETFs?: number;
      reits?: number;
  };
  status?: string; 
}

// --- Local State ---
const goals = ref<Goal[]>([]);
const isLoaded = ref(false);
let unsubscribe: Unsubscribe | null = null;

const EXPECTED_RETURNS = {
  highYieldSavings: 0.03, // use 3% savings
  sgGovSecurities: 0.03, // use 3% securities
  indexFundsETFs: 0.085, // use 8.5% for ETF
  reits: 0.058,          // use 5.8% for reits
};

onMounted(() => {
  console.log("DashboardStatic: Component Mounted.");
  const auth = getAuth();
  const authUnsubscribe = onAuthStateChanged(auth, (user) => {
    console.log("DashboardStatic: Auth state changed.");
    if (user) {
      console.log("DashboardStatic: User FOUND:", user.uid);
      const goalsCollection = collection(db, `users/${user.uid}/goals`);
      console.log("DashboardStatic: Setting up Firestore listener...");
      if (unsubscribe) unsubscribe();
      unsubscribe = onSnapshot(goalsCollection, (querySnapshot) => {
        console.log("DashboardStatic: Firestore data received.");
        try {
          goals.value = querySnapshot.docs.map(doc => doc.data() as Goal);
          console.log('DashboardStatic: Goals processed:', goals.value.length, JSON.parse(JSON.stringify(goals.value)));
          isLoaded.value = true;
        } catch (e) { console.error("Error processing goals:", e); isLoaded.value = true; }
      }, (error) => { console.error("Firestore listener error:", error); goals.value = []; isLoaded.value = true; });
    } else { goals.value = []; isLoaded.value = true; if (unsubscribe) unsubscribe(); }
  });
  onUnmounted(() => { if (unsubscribe) unsubscribe(); authUnsubscribe(); });
});

const formatCurrency = (amount: number | undefined | null): string => {
  if (typeof amount !== 'number' || isNaN(amount)) return '$0';
  return new Intl.NumberFormat('en-SG', { style: 'currency', currency: 'SGD', minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(amount);
};

const getTargetYear = (goal: Goal, currentYear: number): number => {
    let year = currentYear;
    const dateVal = goal.targetDate;
    if (dateVal) { try { if (dateVal instanceof Timestamp) { year = dateVal.toDate().getFullYear(); } else if (dateVal instanceof Date) { year = dateVal.getFullYear(); } else { const p = new Date(dateVal as any); if (!isNaN(p.getTime())) { year = p.getFullYear(); } } } catch {/* Default */} }
    return isNaN(year) ? currentYear : year;
}

const monthlyContribution = computed(() => goals.value.reduce((sum, goal) => sum + (goal.monthlyContribution ?? 0), 0));
const activeGoalsCount = computed(() => goals.value.length);
const totalTargetValue = computed(() => goals.value.reduce((sum, goal) => sum + (goal.targetAmount ?? 0), 0));

const latestTargetYear = computed(() => {
    const currentYear = new Date().getFullYear();
    if (!goals.value || goals.value.length === 0) return currentYear;
    return goals.value.reduce((latestY, goal) => Math.max(latestY, getTargetYear(goal, currentYear)), currentYear);
});

const projectionResult = computed(() => {
  console.log("--- Recalculating Projection (Graph Logic) ---");
  try {
    if (!isLoaded.value || goals.value.length === 0) return 0;

    const currentYear = new Date().getFullYear();
    const finalYear = latestTargetYear.value;
    const totalYears = Math.max(0, finalYear - currentYear);
    console.log(`  Projecting up to year: ${finalYear} (${totalYears} years)`);

    const totalFutureValue = goals.value.reduce((totalSum, goal) => {
      let weightedReturn = 0;
      const allocation = goal.allocation;
      if (allocation) {
        weightedReturn = ((allocation.highYieldSavings ?? 0) / 100 * EXPECTED_RETURNS.highYieldSavings) +
                         ((allocation.sgGovSecurities ?? 0) / 100 * EXPECTED_RETURNS.sgGovSecurities) +
                         ((allocation.indexFundsETFs ?? 0) / 100 * EXPECTED_RETURNS.indexFundsETFs) +
                         ((allocation.reits ?? 0) / 100 * EXPECTED_RETURNS.reits);
      }
      console.log(`\nProcessing Goal "${goal.title || 'Untitled'}": Weighted Return=${(weightedReturn*100).toFixed(2)}%`);

      let currentSavings = goal.currentValue ?? 0;
      const PMT = goal.monthlyContribution ?? 0;
      console.log(`  Start PV=${currentSavings}, PMT=${PMT}`);

      for (let yearIndex = 0; yearIndex < totalYears; yearIndex++) {
        const yearNumber = currentYear + yearIndex + 1;

        const shouldContribute = !(goal.status === 'completed'); 
        const annualContribution = shouldContribute ? (PMT * 12) : 0;

        currentSavings = (currentSavings + annualContribution) * (1 + weightedReturn);

        const goalTarget = goal.targetAmount ?? Infinity;
        if (currentSavings >= goalTarget) {
        }
        console.log(`    Year ${yearNumber}: Annual Contrib=${annualContribution}, End Value=${currentSavings.toFixed(2)}`);
      }
      console.log(`  End Future Value (at ${finalYear}) for Goal: ${currentSavings?.toFixed(2)}`);
      return totalSum + (isNaN(currentSavings) ? 0 : currentSavings);
    }, 0);

    const targetVal = totalTargetValue.value;
    const result = totalFutureValue - targetVal;
    console.log(`\nRESULTS (Graph Logic): TotalFV=${totalFutureValue?.toFixed(2)}, Target=${targetVal?.toFixed(2)}, Result=${result?.toFixed(2)}`);

    return isNaN(result) ? 0 : result;

  } catch (e) {
    console.error("Error calculating projectionResult:", e);
    return 0;
  }
});


const isShortfall = computed(() => (projectionResult.value ?? 0) < 0);
const displayProjectionAmount = computed(() => Math.abs(projectionResult.value ?? 0));
</script>

<style scoped>
.loading-state {
  grid-column: 1 / -1;
  text-align: center;
  padding: 2rem;
  color: #8a8f98;
}
.dashboard-container {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 1rem;
  width: 100%;
  padding: 1rem 25px;
  box-sizing: border-box; 
}
.stat-card {
  background-color: #1a1d21;
  border-radius: 0.75rem;
  padding: 1.5rem;
  display: flex;
  flex-direction: column;
  border: 1px solid #2d3035;
}
.stat-value {
  font-size: 2.25rem;
  font-weight: 700;
  color: #ffffff;
  margin-bottom: 0.25rem;
}
.stat-label {
  font-size: 0.875rem;
  color: #8a8f98;
}
.stat-value.projected-excess {
  color: #4ade80;
}
.stat-value.projected-shortfall {
  color: #f87171;
}

@media (max-width: 1024px) {
  .dashboard-container {
    grid-template-columns: repeat(2, 1fr);
  }
}
@media (max-width: 640px) {
  .dashboard-container {
    grid-template-columns: 1fr;
  }
}
</style>