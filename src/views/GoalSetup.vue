<template>
    <div class="goals-setup-page">
    <GoalsHeader />
    <MonthlyBudgetSummary
        :monthlySavingsAvailable="monthlySavingsAvailable ?? 0"
        :totalGoalContributions="totalGoalContributions"
        :remainingSavings="remainingSavings"
        :showSavingsWarning="showSavingsWarning"
        :showExceededWarning="showExceededWarning"
        :showZeroRemainingRequiredWarning="showZeroRemainingRequiredWarning"
    />

    <div v-if="isLoading" class="loading-indicator">Loading Your Data...</div>
    <div v-else class="goal-items-container">
        <GoalItem
            v-for="(goal, index) in goals"
            :key="goal.id"
            :goalData="goal"
            :goalIndex="index"
            @update-goal="updateGoal"
            @remove-goal="removeGoal"
        />
    </div>

    <GoalsFooter
        @add-goal="addGoal"
        @complete-setup="completeGoalSetup"
        :canComplete="canCompleteSetup"
        :allocationWarning="showAllocationWarning"
        :remainingSavingsWarning="showZeroRemainingRequiredWarning"
        :targetYearWarning="anyGoalHasTargetYearError"
    />
    </div>
</template>

<script>
import GoalsHeader from '@/components/GoalsSetup/GoalsHeader.vue';
import MonthlyBudgetSummary from '@/components/GoalsSetup/MonthlyBudgetSummary.vue';
import GoalItem from '@/components/GoalsSetup/GoalItem.vue';
import GoalsFooter from '@/components/GoalsSetup/GoalsFooter.vue';
import { toast } from 'vue-sonner'

import { auth, db } from '@/firebase.js';
import { doc, getDoc, collection, getDocs, writeBatch, deleteDoc, serverTimestamp } from 'firebase/firestore';

export default {
    name: 'GoalSetup',
    components: {
    GoalsHeader, MonthlyBudgetSummary, GoalItem, GoalsFooter,
    },
    data() {
        return {
        monthlySavingsAvailable: null,
        goals: [],
        nextGoalId: 0,
        isLoading: true,
        hasUnsavedChanges: false,
        tempProfileData: null,
        profileWasChanged: false,
        };
    },
    computed: {
        totalGoalContributions() {
            if (!this.goals || this.goals.length === 0) return 0;
            return this.goals.reduce((sum, goal) => sum + Number(goal.monthlyContribution || 0), 0);
        },
        remainingSavings() {
            if (this.monthlySavingsAvailable === null) return 0;
            return parseFloat((this.monthlySavingsAvailable - this.totalGoalContributions).toFixed(2));
        },
        showExceededWarning() {
            return this.monthlySavingsAvailable !== null && this.totalGoalContributions > this.monthlySavingsAvailable;
        },
        showSavingsWarning() {
            return this.remainingSavings > 0 && !this.showExceededWarning;
        },
        showZeroRemainingRequiredWarning() {
            return this.monthlySavingsAvailable !== null && this.remainingSavings !== 0 && !this.showExceededWarning;
        },
        allGoalsHaveValidAllocation() {
            if (!this.goals || this.goals.length === 0) return true;
            return this.goals.every(goal => goal && goal.isValidAllocation === true);
        },
        showAllocationWarning() {
            return this.goals.length > 0 && !this.allGoalsHaveValidAllocation;
        },
        anyGoalHasTargetYearError() {
            if (!this.goals || this.goals.length === 0) return false;
            return this.goals.some(goal => goal && goal.hasTargetYearError === true);
        },
        canCompleteSetup() {
            if (this.isLoading || this.monthlySavingsAvailable === null) return false;

            return this.remainingSavings === 0 &&
                    this.allGoalsHaveValidAllocation &&
                    !this.anyGoalHasTargetYearError;
        },
        isSetupIncomplete() {
            if (this.isLoading || this.monthlySavingsAvailable === null) return true;

            return this.remainingSavings !== 0 ||
                    this.showAllocationWarning ||
                    this.anyGoalHasTargetYearError;
        }
    },
    async mounted() {
        this.isLoading = true;
        const user = auth.currentUser;

        if (!user) {
            alert("Authentication error. Please log in.");
            this.$router.push('/auth');
            this.isLoading = false;
            return;
        }

    try {
        if (window.history.state && window.history.state.profileData) {
            this.tempProfileData = window.history.state.profileData;
            this.profileWasChanged = window.history.state.profileChanged || false;
            this.monthlySavingsAvailable = (this.tempProfileData.monthlyIncome ?? 0) - (this.tempProfileData.monthlyExpenditure ?? 0);
            if (isNaN(this.monthlySavingsAvailable)) this.monthlySavingsAvailable = 0;
        } else {
            const userDocSnap = await getDoc(doc(db, 'users', user.uid));
            if (userDocSnap.exists()) {
                const userProfile = userDocSnap.data();
                this.monthlySavingsAvailable = (userProfile.monthlyIncome ?? 0) - (userProfile.monthlyExpenditure ?? 0);
                if (isNaN(this.monthlySavingsAvailable)) this.monthlySavingsAvailable = 0;
                this.tempProfileData = { monthlyIncome: userProfile.monthlyIncome, monthlyExpenditure: userProfile.monthlyExpenditure, age: userProfile.age, retirementAge: userProfile.retirementAge, email: userProfile.email, displayName: userProfile.displayName };
                this.profileWasChanged = false;
            } else { throw new Error("Profile not found"); }
        }

        const goalsSnapshot = await getDocs(collection(db, 'users', user.uid, 'goals'));
        if (goalsSnapshot.empty && this.goals.length === 0) {
            this.addDefaultGoal();
            this.hasUnsavedChanges = true;
        } else {
            this.goals = goalsSnapshot.docs.map(doc => {
                const data = doc.data();
                const alloc = data.allocation || {};
                const totalAlloc = (parseInt(alloc.highYieldSavings || 0) + parseInt(alloc.sgGovSecurities || 0) + parseInt(alloc.indexFundsETFs || 0) + parseInt(alloc.reits || 0));
                const targetYear = data.targetDate ? data.targetDate.toDate().getFullYear() : new Date().getFullYear() + 5;
                const currentYear = new Date().getFullYear();
                const hasYearErrorOnInit = !targetYear || !Number.isInteger(targetYear) || targetYear < currentYear;

                return {
                    firestoreId: doc.id, id: this.nextGoalId++,
                    goalTitle: data.title || '', category: data.category || 'Other',
                    targetAmount: data.targetAmount || 0, currentAmount: data.currentValue || 0,
                    monthlyContribution: data.monthlyContribution || 0,
                    targetYear: targetYear,
                    allocations: data.allocation || { highYieldSavings: 0, sgGovSecurities: 0, indexFundsETFs: 0, reits: 0 },
                    isValidAllocation: totalAlloc === 100,
                    hasTargetYearError: hasYearErrorOnInit
                };
            });
        }
    } catch (error) {
        console.error("GoalSetup Error:", error.message);
        if (error.message === "Profile not found") {
            alert("Please complete your financial profile first.");
            this.$router.push('/profilesetup');
        } else {
            alert("Error loading your financial data. Please try again.");
        }
    } finally {
        this.isLoading = false;
        this.$nextTick(() => { this.hasUnsavedChanges = false; });
    }
    },
    methods: {
        addDefaultGoal() {
            if (this.goals.length === 0) {
                this.goals.push({
                    id: this.nextGoalId++,
                    goalTitle: 'Retirement Savings',
                    category: 'Retirement',
                    targetAmount: 1000000,
                    currentAmount: 0,
                    monthlyContribution: Math.min(500, this.monthlySavingsAvailable > 0 ? Math.floor(this.monthlySavingsAvailable * 0.5) : 500),
                    targetYear: new Date().getFullYear() + 25,
                    allocations: {
                        highYieldSavings: 0,
                        sgGovSecurities: 0,
                        indexFundsETFs: 60,
                        reits: 40
                    },
                    isValidAllocation: true,
                    hasTargetYearError: false
                });
                this.hasUnsavedChanges = true;
            }
        },
        addGoal() {
            const rem = this.remainingSavings;
            const defCon = 0;
            this.goals.push({
                id: this.nextGoalId++,
                goalTitle: '',
                category: 'Other',
                targetAmount: 10000,
                currentAmount: 0,
                monthlyContribution: defCon,
                targetYear: new Date().getFullYear() + 5,
                allocations: {
                    highYieldSavings: 100,
                    sgGovSecurities: 0,
                    indexFundsETFs: 0,
                    reits: 0
                },
                isValidAllocation: true,
                hasTargetYearError: false
            });
            this.hasUnsavedChanges = true;
        },
        updateGoal(updatedGoalData) {
            const index = this.goals.findIndex(g => g.id === updatedGoalData.id);
            if (index === -1) return;
            
            const originalGoalData = this.goals[index]; 

            const newCurrent = Number(updatedGoalData.currentAmount || 0);
            const newTarget = Number(updatedGoalData.targetAmount || 0);

            if (newCurrent > newTarget) {
                toast.warning('Current Savings cannot exceed the Target Amount.');
                
                this.goals.splice(index, 1, originalGoalData); 
                return; 
            }

            const originalContribution = Number(originalGoalData.monthlyContribution || 0);
            const updatedContribution = Number(updatedGoalData.monthlyContribution || 0);
            
            if (updatedContribution > originalContribution) {
                const goalsMinusOriginal = this.goals.reduce((sum, goal, i) => {
                    return sum + Number(i === index ? 0 : goal.monthlyContribution || 0);
                }, 0);
                
                const potentialTotal = goalsMinusOriginal + updatedContribution; 
                
                if (potentialTotal > this.monthlySavingsAvailable) {
                    toast.warning('Cannot increase contribution. Total exceeds available savings.');
                    
                    this.goals.splice(index, 1, originalGoalData); 
                    return;
                }
            }
            
            this.goals.splice(index, 1, updatedGoalData);
            this.hasUnsavedChanges = true;
        },
        async removeGoal(goalIdToRemove) {
            const idx = this.goals.findIndex(g => g.id === goalIdToRemove);
            if (idx === -1) return;
            const data = this.goals[idx];
            this.goals.splice(idx, 1);
            this.hasUnsavedChanges = true;
            if (data.firestoreId) {
                const user = auth.currentUser;
                if (user) {
                    try {
                        await deleteDoc(doc(db, 'users', user.uid, 'goals', data.firestoreId));
                        toast.info('Goal removed');
                    } catch (e) {
                        console.error("Err deleting goal:", e);
                    }
                }
            }
        },
        async completeGoalSetup() {
            if (!this.canCompleteSetup) {
                if (this.anyGoalHasTargetYearError) {
                    alert('Invalid Target Year.');
                } else if (this.showAllocationWarning) {
                    alert('Invalid allocations.');
                } else if (this.showZeroRemainingRequiredWarning) {
                    alert('Remaining must be $0.');
                } else {
                    alert('Cannot complete setup.');
                }
                return;
            }
            const user = auth.currentUser;
            if (!user) {
                alert("Auth error.");
                return;
            }
            console.log('Saving profile and goals...');
            this.isLoading = true;
            const batch = writeBatch(db);
            const userRef = doc(db, 'users', user.uid);
            const profileDataToSave = {
                ...this.tempProfileData,
                isSetupComplete: true,
                goalsSetupCompletedAt: serverTimestamp(),
                updatedAt: serverTimestamp()
            };
            if (!this.originalProfileData) {
                profileDataToSave.createdAt = serverTimestamp();
                profileDataToSave.currentSavings = 0;
                profileDataToSave.riskAppetite = 'moderate';
            }
            batch.set(userRef, profileDataToSave, {
                merge: true
            });
            let currentIds = [];
            try {
                const gs = await getDocs(collection(db, 'users', user.uid, 'goals'));
                currentIds = gs.docs.map(d => d.id);
            } catch {}
            const localIds = this.goals.map(g => g.firestoreId).filter(id => id);
            currentIds.forEach(id => {
                if (!localIds.includes(id)) {
                    batch.delete(doc(db, 'users', user.uid, 'goals', id));
                }
            });
            this.goals.forEach(goal => {
                const data = {
                    title: goal.goalTitle,
                    category: goal.category,
                    targetAmount: Number(goal.targetAmount),
                    currentValue: Number(goal.currentAmount),
                    monthlyContribution: Number(goal.monthlyContribution),
                    targetDate: new Date(goal.targetYear, 11, 31),
                    allocation: goal.allocations,
                    status: 'active',
                    updatedAt: serverTimestamp(),
                };
                let ref;
                if (goal.firestoreId) {
                    ref = doc(db, 'users', user.uid, 'goals', goal.firestoreId);
                    batch.update(ref, data);
                } else {
                    ref = doc(collection(db, 'users', user.uid, 'goals'));
                    data.createdAt = serverTimestamp();
                    batch.set(ref, data);
                }
            });
            try {
                await batch.commit();
                this.hasUnsavedChanges = false;
                this.profileWasChanged = false;
                toast.success('Profile and goals saved');
                this.$router.push('/dashboard');
            } catch (e) {
                console.error("Err saving batch:", e);
                alert("Error saving.");
            } finally {
                this.isLoading = false;
            }
        }
    },
    beforeRouteLeave(to, from, next) {
        if (this.isSetupIncomplete) {
            if (this.anyGoalHasTargetYearError) {
                alert('Fix invalid Target Year.');
            } else if (this.remainingSavings !== 0) {
                alert('Remaining must be $0.');
            } else if (this.showAllocationWarning) {
                alert('Allocations must be 100%.');
            } else {
                alert('Complete setup.');
            }
            next(false);
        } else if (this.profileWasChanged || this.hasUnsavedChanges) {
            const pM = this.profileWasChanged ? ' Profile changes lost.' : '';
            const gM = this.hasUnsavedChanges ? ' Unsaved goal changes.' : '';
            const a = window.confirm(`Leave?${gM}${pM}`);
            next(a);
        } else {
            next();
        }
    },
};
</script>

<style scoped>
.goals-setup-page {
    max-width: 900px;
    margin: 0 auto;
    padding: 40px 20px;
    background-color: #121212;
    color: #E0E0E0;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
}

.goal-items-container {
    margin-top: 40px;
    display: flex;
    flex-direction: column;
    gap: 30px;
}

.loading-indicator {
    text-align: center;
    padding: 50px;
    font-size: 1.2rem;
    color: #a0a0a0;
}
</style>