<template>
    <div class="modal-backdrop" @click.self="$emit('close')">
    <div class="modal-content">
        <div class="modal-header">
        <h2 class="modal-title">
            {{ targetUsername }}'s Goals & Allocation
        </h2>
        <button class="close-btn" @click="$emit('close')">×</button>
        </div>

        <div class="modal-body">
        <div v-if="isLoading" class="loading-message">Fetching goals...</div>
        <div v-else-if="goals.length === 0" class="no-goals-message">
            {{ targetUsername }} has no public goals to display.
        </div>
        
        <div v-else class="goal-list">
            <div v-for="goal in goals" :key="goal.id" class="goal-item">
                <div class="goal-header">
                    <span class="icon">🎯</span>
                    <h5 class="goal-title">{{ goal.title }}</h5>
                      <span class="goal-target">Target: ${{ goal.targetAmount.toLocaleString() }} by {{ new Date(goal.targetDate.seconds * 1000).getFullYear() }}</span>
                    <span class="goal-category">{{ goal.category }}</span>
                </div>

                <div class="progress-details">
                    <div class="progress-info">
                        <span class="progress-text">{{ goal.progressPercentage.toFixed(1) }}% complete</span>
                        <span class="monthly-text">${{ goal.monthlyContribution.toLocaleString() }}/month</span>
                    </div>
                    <div class="progress-bar-container">
                        <div class="progress-bar" :style="{ width: goal.progressPercentage + '%' }"></div>
                    </div>
                    <span class="current-amount-text">
                        ${{ goal.currentValue.toLocaleString() }} / ${{ goal.targetAmount.toLocaleString() }}
                    </span>
                </div>

                <div class="allocation-container">
                    <span class="allocation-title">Asset Allocation</span>
                    <div class="allocation-pills">
                        <template v-for="(percent, asset) in goal.allocation">
                            <div v-if="percent > 0"  :key="asset" class="pill":style="{ width: percent + '%', backgroundColor: getAssetColor(asset) }" >
                                <span class="percent">{{ percent }}%</span>
                                <span class="asset-name">{{ formatAsset(asset) }}</span>
                            </div>
                        </template>
                    </div>
                </div>
            </div>
        </div>
        </div>
    </div>
    </div>
</template>

<script>
import { db } from '@/firebase.js';
import { collection, query, getDocs, doc } from 'firebase/firestore';

export default {
    name: 'ViewGoalsModal',
    emits: ['close'],
    props: {
        targetUserId: { type: String, required: true },
        targetUsername: { type: String, required: true }
    },
    data() {
        return {
            goals: [],
            isLoading: true,
        };
    },
    mounted() {
        this.fetchUserGoals();
    },
    methods: {
        getAssetColor(asset) {
            switch (asset) {
                case 'indexFundsETFs': return '#166534';
                case 'sgGovSecurities': return '#9A3412';
                case 'highYieldSavings': return '#1E3A8A';
                case 'reits': return '#6B21A8';
                default: return '#333333';
            }
        },
        formatAsset(asset) {
            if (asset === 'highYieldSavings') return 'Cash';
            if (asset === 'indexFundsETFs') return 'Stocks';
            if (asset === 'sgGovSecurities') return 'Bonds';
            if (asset === 'reits') return 'REITs';
            return asset;
        },
        formatAsset(asset) {
            if (asset === 'highYieldSavings') return 'Cash';
            if (asset === 'indexFundsETFs') return 'Stocks';
            if (asset === 'sgGovSecurities') return 'Bonds';
            if (asset === 'reits') return 'REITs';
            return asset;
        },
        async fetchUserGoals() {
            this.isLoading = true;
            try {
                const goalsRef = collection(db, 'users', this.targetUserId, 'goals');

                const snapshot = await getDocs(goalsRef);

                this.goals = snapshot.docs
                    .filter(doc => doc.id !== 'placeholder')
                    .map(doc => {
                        const data = doc.data();
                        const progress = data.targetAmount > 0 ? (data.currentValue / data.targetAmount) * 100 : 0;
                        
                        return {
                            id: doc.id,
                            ...data,
                            currentValue: data.currentValue || 0,
                            targetAmount: data.targetAmount || 0,
                            progressPercentage: Math.min(100, progress),
                        };
                    });

            } catch (error) {
                console.error("Error fetching target user goals:", error);
                this.goals = [];
                alert("Failed to load goals. User privacy settings may prevent viewing.");
            } finally {
                this.isLoading = false;
            }
        }
    }
};
</script>

<style scoped>

.modal-backdrop {
    position: fixed; top: 0; left: 0; width: 100%; height: 100%;
    background-color: rgba(0, 0, 0, 0.75); display: flex; justify-content: center;
    align-items: center; z-index: 1001;
}

.modal-content {
    background-color: #1a1a1a; border-radius: 12px; width: 90%;
    max-width: 600px;
    box-shadow: 0 8px 25px rgba(0, 0, 0, 0.5); color: #e0e0e0;
}
.modal-header {
    display: flex; justify-content: space-between; align-items: center;
    padding: 20px 25px; border-bottom: 1px solid #333333;
}

.modal-title {
    font-size: 1.3rem; font-weight: 600;
}

.close-btn {
    background: none; border: none; color: #a0a0a0; font-size: 1.5rem; cursor: pointer;
}

.modal-body {
    padding: 25px;
    max-height: 80vh;
    overflow-y: auto;
}

.loading-message, .no-goals-message {
    text-align: center; color: #a0a0a0; padding: 20px;
}

.goal-item {
    background-color: #1a1a1a;
    border: 1px solid #333333;
    border-radius: 8px;
    padding: 20px;
    margin-bottom: 25px;
}

.goal-header {
    display: flex;
    align-items: center;
    gap: 10px;
    flex-wrap: wrap;
}
.icon {
    font-size: 1.5em;
    color: #4A6CFD;
}
.goal-title {
    font-size: 1.2rem;
    font-weight: 600;
    flex-grow: 1;
}
.goal-target, .goal-category {
    font-size: 0.85em;
    color: #a0a0a0;
}
.goal-category {
    padding: 4px 10px;
    background-color: #333;
    border-radius: 4px;
    font-weight: 500;
}

.progress-details {
    margin-bottom: 20px;
}

.progress-info {
    display: flex;
    justify-content: space-between;
    font-size: 0.85em;
    color: #a0a0a0;
    margin-bottom: 5px;
}

.current-amount-text {
    display: block;
    text-align: right;
    font-weight: 600;
    color: #f0f0f0;
    font-size: 0.9em;
    margin-top: 5px;
}

.progress-bar-container {
    height: 10px;
    background-color: #333;
    border-radius: 5px;
    overflow: hidden;
}

.progress-bar {
    height: 100%;
    background-color: #4A6CFD;
    transition: width 0.5s ease-out;
}

.allocation-container {
    padding-top: 5px;
    border-top: 1px dashed #333;
}
.allocation-title {
    font-weight: 600;
    font-size: 0.9em;
    margin-bottom: 10px;
    display: block;
}

.allocation-pills {
    display: flex;
    width: 100%;
    height: 60px;
    border-radius: 8px;
    overflow: hidden;
    margin-top: 10px;
    background-color: #222;
}

.pill {
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    color: white;
    font-weight: 600;
    font-size: 0.9em;
    white-space: nowrap;
    padding: 0 5px;
    transition: width 0.3s ease-out;
    box-sizing: border-box;
    flex-grow: 1;
    flex-shrink: 0;
    min-width: 30px;
}

.percent {
    font-size: 1.1em;
    margin-bottom: 2px;
}

.asset-name {
    font-weight: 400;
    font-size: 0.8em;
    text-transform: capitalize;
}
</style>