<template>
    <div class="performance-hub-container">
      
      <div class="header">
          <h3 class="title">Performance Hub & Community</h3>
          <div class="header-actions">
            <button class="view-requests-btn" @click="showRequestsModal = true">
            View Friend Requests
            <span v-if="incomingRequestCount > 0" class="notification-badge">
                {{ incomingRequestCount > 9 ? '9+' : incomingRequestCount }}
            </span>
        </button>
    <button class="add-friend-btn" @click="showModal = true">➕ Add Friend</button>
</div>
      </div>
      
      <AddFriendModal
    v-if="showModal"
    @close="showModal = false"
    @request-sent="
        showModal = false;
        fetchIncomingRequestCount();
    "
/>

      <FriendRequestsModal
          v-if="showRequestsModal"
          @close="showRequestsModal = false"
          @requests-updated="fetchLeaderboardData"
      />
      
      <DirectAddFriendModal
          v-if="showDirectAddModal"
          :target-user="targetUserForDirectAdd"
          @close="showDirectAddModal = false"
          @request-sent="handleDirectRequestSent"
      />

      <ViewGoalsModal
        v-if="showViewGoalsModal"
        :target-user-id="targetUserForGoals.id"
        :target-username="targetUserForGoals.username"
        @close="showViewGoalsModal = false"
    />
  
      <div class="subtitle-row">
        <span class="subtitle"
        >Compare your investment performance with other users and track your progress</span>
      <div class="community-toggles">
        <button
          :class="['toggle-button', { active: communityTab === 'open' }]"
          @click="communityTab = 'open'"
        >
          Open Community
        </button>
        <button
          :class="['toggle-button', { active: communityTab === 'friends' }]"
          @click="communityTab = 'friends'"
        >
          My Friends
        </button>
      </div>
    </div>

  
      <div class="community-leaderboard">
          <h4 style="margin-bottom: 0;">Community Leaderboard (Top 10 Users)</h4>
          <h4></h4>
          
          <div v-if="communityTab === 'open'">
              <div v-for="(user, index) in sortedUsers" :key="user.id" class="leaderboard-item-wrapper">
                  
                  <div v-if="user.isCurrentUser && index > 0" class="current-user-break-container">
                      <span class="break-text">  ●  ●  ●</span>
                  </div>

                  <div class="leaderboard-item">
                      <div :class="['user-row', { 'current-user': user.isCurrentUser }]">
                          
                          <div class="rank-column">
                          <span v-if="!user.isCurrentUser && index === 0" class="medallion medallion-1">🥇</span>
                          <span v-else-if="!user.isCurrentUser && index === 1" class="medallion medallion-2">🥈</span>
                          <span v-else-if="!user.isCurrentUser && index === 2" class="medallion medallion-3">🥉</span>
                          <span v-else-if="user.isCurrentUser" class="medallion you-icon">💎</span>
                          <span v-else-if="!user.isCurrentUser" class="rank">#{{ index + 1 }}</span>
                      </div>
  
                      <div class="username-block">
                          <span class="username">{{ user.isCurrentUser ? user.username + ' (You)' : user.username }}</span>
                          <span class="role">
                            {{
                                user.isCurrentUser
                                ? 'Your Performance'
                                : isUserAFriend(user.id)
                                    ? 'Friend'
                                    : 'Community Member'
                            }}
                            </span>

                      </div>
                      <div class="metrics-wrapper">
                        <div class="metric-col">
                            <span class="metric-label">Total Savings</span>
                            <span class="metric-value total-savings-val">${{ user.totalSavings.toLocaleString() }}</span>
                        </div>
                        
                        <div class="metric-col">
                            <span class="metric-label">Monthly</span>
                            <span class="metric-value monthly-savings-val">${{ user.monthlySavings.toLocaleString() }}</span>
                        </div>
                        
                        <div class="metric-col">
                            <span class="metric-label">Returns</span>
                            <span class="metric-value returns-val">{{ user.returns.toFixed(1) }}%</span>
                        </div>
                        
                        <div class="metric-col">
                            <span class="metric-label">Savings Rate</span>
                            <span class="metric-value savings-rate-val">{{ user.savingsRate.toFixed(0) }}%</span>
                        </div>
                      <div></div>
                      <div></div>
                    </div>
                  </div>
  
                  <div :class="['goals-row', { 'current-user-goals': user.isCurrentUser }]">
                      
                      <span class="goals-label">Goals Progress</span>
  
                      <div class="goal-progress-bar-container">
                          <div class="goal-progress-bar" :style="{ width: (user.goalsCompleted / user.totalGoals) * 100 + '%' }"></div>
                      </div>
  
                      <span class="goals-completed-text">{{ user.goalsCompleted }}/{{ user.totalGoals }} completed</span>
                      
                      <button
                        v-if="!user.isCurrentUser && !isUserAFriend(user.id)"
                        class="add-friend-small-btn"
                        @click="openDirectAddModal(user.id, user.username)"
                    >
                        ➕ Add Friend
                    </button>
                      
                    <button class="view-goals-btn"@click="openViewGoalsModal(user.id, user.username)">View Goals</button>
                      
                  </div>
              </div>
          </div>
          </div>
          
          <div v-else-if="communityTab === 'friends'">
              <div v-if="myFriendsLeaderboard.length === 0" class="no-friends-message">
                  You haven't added any friends yet.
              </div>
              
              <div v-else v-for="(user, index) in myFriendsLeaderboard" :key="user.id" class="leaderboard-item">
                  <div class="user-row">
                      
                      <div class="rank-column">
                          <span class="rank">#{{ index + 1 }}</span>
                      </div>
  
                      <div class="username-block">
                          <span class="username">{{ user.username }}</span>
                      </div>
  
                      <div class="metric-col">
                          <span class="metric-label">Total Savings</span>
                          <span class="metric-value total-savings-val">${{ user.totalSavings.toLocaleString() }}</span>
                      </div>
                      
                      <div class="metric-col">
                          <span class="metric-label">Monthly</span>
                          <span class="metric-value monthly-savings-val">${{ user.monthlySavings.toLocaleString() }}</span>
                      </div>
                      
                      <div class="metric-col">
                          <span class="metric-label">Returns</span>
                          <span class="metric-value returns-val">{{ user.returns.toFixed(1) }}%</span>
                      </div>
                      
                      <div class="metric-col">
                          <span class="metric-label">Savings Rate</span>
                          <span class="metric-value savings-rate-val">{{ user.savingsRate.toFixed(0) }}%</span>
                      </div>
                      <div></div>
                      <div></div>
                  </div>
  
                  <div class="goals-row">
                      
                      <span class="goals-label">Goals Progress</span>
  
                      <div class="goal-progress-bar-container">
                          <div class="goal-progress-bar" :style="{ width: (user.goalsCompleted / user.totalGoals) * 100 + '%' }"></div>
                      </div>
  
                      <span class="goals-completed-text">{{ user.goalsCompleted }}/{{ user.totalGoals }} completed</span>

                      <button class="unfriend-btn" @click="handleUnfriend(user.id, user.username)">Unfriend</button>
                      
                      <button class="view-goals-btn"@click="openViewGoalsModal(user.id, user.username)" >View Goals</button>
                  </div>
              </div>
          </div>
      </div>
    </div>
  </template>
  
  <script>
  import { auth, db } from '@/firebase.js';
  import { doc, getDoc, collection, getDocs, setDoc, writeBatch, serverTimestamp, query, where } from 'firebase/firestore'; 
  import AddFriendModal from '@/components/Dashboard/AddFriendModal.vue';
  import FriendRequestsModal from '@/components/Dashboard/FriendRequestsModal.vue';
  import DirectAddFriendModal from '@/components/Dashboard/DirectAddFriendModal.vue';
  import ViewGoalsModal from '@/components/Dashboard/ViewGoalsModal.vue';
  import { toast } from 'vue-sonner'

  const EXPECTED_RETURNS = {
  highYieldSavings: 0.03, // 3.0%
  sgGovSecurities: 0.03,  // 3.0%
  indexFundsETFs: 0.085,  // 8.5%
  reits: 0.058,           // 5.8%
};
  
  export default {
    name: 'PerformanceHub',
    components: {
      AddFriendModal,
      FriendRequestsModal,
      DirectAddFriendModal,
      ViewGoalsModal,
    },
    props: { /* ... */ },
    data() {
      return {
        communityTab: 'open',
        communityUsers: [],
        currentUserId: auth.currentUser ? auth.currentUser.uid : null,
        currentUserDisplayName: auth.currentUser ? auth.currentUser.displayName || auth.currentUser.email.split('@')[0] : 'You',
        showModal: false,
        showRequestsModal: false,
        
        showViewGoalsModal: false,
        targetUserForGoals: { id: null, username: '' },
        
        showDirectAddModal: false,
        targetUserForDirectAdd: { id: null, username: '' },
        viewerFriendUIDs: [],
        
        friendList: [],
        incomingRequestCount: 0,
      };
    },
    computed: {
      sortedUsers() {
        const users = [...this.communityUsers];
        const currentUser = users.find(u => u.id === this.currentUserId);
        const otherUsers = users.filter(u => u.id !== this.currentUserId);
  
        otherUsers.sort((a, b) => b.totalSavings - a.totalSavings);

        const topOtherUsers = otherUsers.slice(0, 9);
        
        let finalUsers = [];

        if (currentUser) {
            const isCurrentUserInTop = topOtherUsers.some(u => u.id === this.currentUserId);

            if (!isCurrentUserInTop) {
                finalUsers = [...topOtherUsers, currentUser];
            } else {
                finalUsers = topOtherUsers;
            }
        } else {
            finalUsers = topOtherUsers;
        }
        
        const allSorted = [...otherUsers, currentUser].filter(Boolean);
        
        const currentUserIndex = allSorted.findIndex(u => u.id === this.currentUserId);
        
        if (currentUserIndex > 9 || currentUserIndex === -1) {
            const topTen = allSorted.slice(0, 10);

            if (currentUser && currentUserIndex === -1 || (currentUser && !topTen.includes(currentUser))) {
                return [...topTen.filter(u => u.id !== this.currentUserId), currentUser];
            } else {
                return topTen;
            }
        }
        return allSorted.slice(0, 10);
      },
      myFriendsLeaderboard() {
        const friendUIDs = this.friendList.map(f => f.id);
        
        let friendsData = this.communityUsers.filter(user => friendUIDs.includes(user.id));
        
        friendsData = friendsData.map(friend => ({
            ...friend,
            since: this.friendList.find(f => f.id === friend.id)?.since || null
        }));
        
        friendsData.sort((a, b) => b.totalSavings - a.totalSavings);
        
        return friendsData;
      }
    },
    watch: {
      communityTab(newTab) {
          if (newTab === 'friends' && this.friendList.length === 0) {
              this.fetchFriendData();
          }
      }
    },
    mounted() {
      this.fetchLeaderboardData();
      this.fetchIncomingRequestCount();
    },
    methods: {
        openViewGoalsModal(targetId, targetUsername) {
          this.targetUserForGoals = { id: targetId, username: targetUsername };
          this.showViewGoalsModal = true;
        },
        async fetchIncomingRequestCount() {
            if (!this.currentUserId) {
                this.incomingRequestCount = 0;
                return;
            }
            try {
                const incomingRef = collection(db, 'users', this.currentUserId, 'friendRequests');
                const q = query(incomingRef, where('status', '==', 'pending'), where('type', '==', 'incoming'));
                const snapshot = await getDocs(q);

                this.incomingRequestCount = snapshot.docs
                    .filter(doc => doc.id !== 'placeholder')
                    .length;
                    
            } catch (error) {
                console.error("Error fetching incoming request count:", error);
                this.incomingRequestCount = 0;
            }
        },
        isUserAFriend(userId) {
            return this.friendList.some(friend => friend.id === userId);
        },

        async handleUnfriend(friendId, friendUsername) {
            if (!this.currentUserId) return;

            if (!confirm(`Are you sure you want to unfriend ${friendUsername}? This action cannot be undone.`)) {
                return;
            }

            try {
                const batch = writeBatch(db);
                const currentUserFriendRef = doc(db, 'users', this.currentUserId, 'friends', friendId);
                const friendUserFriendRef = doc(db, 'users', friendId, 'friends', this.currentUserId);

  
                batch.delete(currentUserFriendRef);
                batch.delete(friendUserFriendRef);


                await batch.commit();

                toast.info(`Successfully unfriended ${friendUsername}.`);

                await this.fetchLeaderboardData();

            } catch (error) {
                console.error("Error unfriending user:", error);
                alert(`Failed to unfriend ${friendUsername}. Please try again.`);
            }
        },

        openDirectAddModal(targetId, targetUsername) {
            this.targetUserForDirectAdd = { id: targetId, username: targetUsername };
            this.showDirectAddModal = true;
        },

        handleDirectRequestSent() {
            this.showDirectAddModal = false;
            this.fetchLeaderboardData();
            this.fetchIncomingRequestCount();
        },
        
        async sendDirectFriendRequest(targetUserId, targetUsername) {
            if (!this.currentUserId) {
                alert("You must be logged in to send a friend request.");
                return;
            }

            if (targetUserId === this.currentUserId) {
                alert("You cannot send a friend request to yourself.");
                return;
            }

            try {
                const targetRequestsRef = doc(db, 'users', targetUserId, 'requests', this.currentUserId);
                
                const targetRequestDoc = await getDoc(targetRequestsRef);
                
                const isAlreadyFriend = this.friendList.some(f => f.id === targetUserId);

                if (isAlreadyFriend) {
                    alert(`${targetUsername} is already your friend.`);
                    return;
                }
                if (targetRequestDoc.exists()) {
                    alert(`Request already pending with ${targetUsername}.`);
                    return;
                }
                

                await setDoc(targetRequestsRef, {
                    senderId: this.currentUserId,
                    senderDisplayName: this.currentUserDisplayName,
                    sentAt: serverTimestamp(),
                    status: 'pending'
                });

                alert(`Friend request sent successfully to ${targetUsername}!`);
                
                this.$emit('request-sent-direct');

            } catch (error) {
                console.error("Error sending direct friend request:", error);
                alert(`Failed to send request to ${targetUsername}. Please try again.`);
            }
        },

      async fetchFriendUIDs() {
          const user = auth.currentUser;
          if (!user) return;
          
          try {
              const friendsRef = collection(db, 'users', user.uid, 'friends');
              const friendsSnapshot = await getDocs(friendsRef);
              this.friendList = friendsSnapshot.docs
                .filter(doc => doc.id !== 'placeholder')
                .map(doc => ({
                    id: doc.id,
                    since: doc.data().since,
                    displayName: doc.data().displayName
                }));
          } catch (error) {
              console.error("Error fetching friend list UIDs:", error);
          }
      },
      async fetchFriendData() {
          await this.fetchFriendUIDs();
          await this.fetchLeaderboardData();
      },
      async getGoalData(uid) {
        try {
            const goalsCollection = collection(db, 'users', uid, 'goals');
            const goalSnapshot = await getDocs(goalsCollection);
            
            let totalGoals = 0;
            let goalsCompleted = 0;
            let totalCurrentValue = 0;
            
            let totalAllocatedValue = 0;
            let totalWeightedSum = 0;

            goalSnapshot.forEach(doc => {
                const goal = doc.data();
                if (doc.id !== 'placeholder') {
                    totalGoals += 1;
                    const currentValue = parseFloat(goal.currentValue || 0);
                    totalCurrentValue += currentValue;
                    
                    if (goal.targetAmount > 0 && currentValue >= goal.targetAmount) {
                        goalsCompleted += 1;
                    }

                    const allocation = goal.allocation || {};
                    const goalWeightedReturn =
                        ((allocation.highYieldSavings ?? 0) / 100 * EXPECTED_RETURNS.highYieldSavings) +
                        ((allocation.sgGovSecurities ?? 0) / 100 * EXPECTED_RETURNS.sgGovSecurities) +
                        ((allocation.indexFundsETFs ?? 0) / 100 * EXPECTED_RETURNS.indexFundsETFs) +
                        ((allocation.reits ?? 0) / 100 * EXPECTED_RETURNS.reits);
                    
                    totalWeightedSum += currentValue * goalWeightedReturn;
                    totalAllocatedValue += currentValue;
                }
            });

            const weightedAverageReturn = totalAllocatedValue > 0
                ? (totalWeightedSum / totalAllocatedValue)
                : (EXPECTED_RETURNS.indexFundsETFs + EXPECTED_RETURNS.reits) / 2;

            return {
                goalsCompleted,
                totalGoals,
                totalCurrentValue,
                weightedAverageReturn: weightedAverageReturn * 100
            };

        } catch (error) {
            console.error("Error fetching goal data for user", uid, error);
            return { goalsCompleted: 0, totalGoals: 0, totalCurrentValue: 0, weightedAverageReturn: 0 };
        }
    },

    async fetchLeaderboardData() {
        await this.fetchFriendUIDs();
        this.fetchIncomingRequestCount();
        
        const viewerFriendUIDs = this.friendList.map(f => f.id);

        try {
            const querySnapshot = await getDocs(collection(db, "users"));
            const userProfiles = [];

            for (const doc of querySnapshot.docs) {
                const data = doc.data();
                const uid = doc.id;

                const isCurrentUser = uid === this.currentUserId;
                const privacySetting = data.privacySetting || 'public';
                const isFriend = viewerFriendUIDs.includes(uid);

                if (!isCurrentUser) {
                    if (privacySetting === 'private') { continue; }
                    if (privacySetting === 'friends' && !isFriend) { continue; }
                }

                const monthlyIncome = parseFloat(data.monthlyIncome || 0);
                const monthlyExpenditure = parseFloat(data.monthlyExpenditure || 0);
                const monthlySavings = monthlyIncome - monthlyExpenditure;
                const savingsRate = monthlyIncome > 0 ? (monthlySavings / monthlyIncome) * 100 : 0;

                const { goalsCompleted, totalGoals, totalCurrentValue, weightedAverageReturn } = await this.getGoalData(uid);
                
                const calculatedReturns = weightedAverageReturn;

                userProfiles.push({
                    id: uid,
                    username: data.displayName || 'Anon User',
                    monthlySavings: monthlySavings,
                    totalSavings: totalCurrentValue,
                    returns: calculatedReturns,
                    savingsRate: savingsRate,
                    goalsCompleted: goalsCompleted,
                    totalGoals: totalGoals,
                    isCurrentUser: isCurrentUser
                });
            }

            this.communityUsers = userProfiles;

        } catch (error) {
            console.error("Error fetching community leaderboard data:", error);
        }
    }
  }
  }
  </script>
`
<style scoped>
.performance-hub-container {
  color: #e0e0e0;
  padding: 20px;
  background-color: #1e1e1e;
  border-radius: 8px;
  border: 1px solid #2a2a2a;
}

.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 15px;
  padding-bottom: 15px;
  border-bottom: 1px solid #2a2a2a;
  flex-wrap: wrap;
  gap: 15px;
}

.header-actions {
  display: flex;
  gap: 10px;
  flex-shrink: 0;
}

.view-requests-btn,
.add-friend-btn {
  background-color: transparent;
  color: #ffffff;
  border: 1px solid;
  padding: 8px 15px;
  border-radius: 6px;
  cursor: pointer;
  font-size: 0.9rem;
  font-weight: 500;
  white-space: nowrap;
  transition: background-color 0.3s, color 0.3s;
  position: relative;
  display: flex;
  align-items: center;
  gap: 5px;
  font-family: Avenir, Helvetica, Arial, sans-serif;
}

.view-requests-btn {
  border-color: #fbbf24;
}

.add-friend-btn {
  border-color: #4a6cfd;
}

.view-requests-btn:hover {
  background-color: #fbbf24;
  color: #1a1a1a;
}

.add-friend-btn:hover {
  background-color: #4a6cfd;
  border-color: #4a6cfd;
}

.notification-badge {
  position: absolute;
  top: -5px;
  right: -8px;
  background-color: #F87171;
  color: white;
  border-radius: 50%;
  padding: 0;
  min-width: 18px;
  height: 18px;
  line-height: 18px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.7rem;
  font-weight: 700;
  box-shadow: 0 0 0 2px #1e1e1e;
}

.title {
  font-size: 1.6rem;
  font-weight: 600;
  color: #ffffff;
  margin: 0;
  margin-right: 15px;
}

.unfriend-btn {
  background-color: transparent;
  color: #F87171;
  border: 1px solid #F87171;
  padding: 6px 15px;
  border-radius: 6px;
  cursor: pointer;
  font-size: 0.8em;
  white-space: nowrap;
  transition: background-color 0.2s, color 0.2s;
  justify-self: end;
}
.unfriend-btn:hover {
  background-color: #F87171;
  color: #1a1a1a;
}

.no-friends-message {
  text-align: center;
  color: #a0a0a0;
  padding: 40px;
}

.subtitle-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 25px;
  flex-wrap: wrap;
  gap: 15px;
}

.subtitle {
  font-size: 0.95rem;
  color: #a0a0a0;
  flex-grow: 1;
  min-width: 200px;
}

.community-toggles {
  display: flex;
  background-color: #1a1a1a;
  border-radius: 8px;
  padding: 5px;
  flex-shrink: 0;
}

.toggle-button {
  flex-grow: 1;
  flex-shrink: 0;
  background-color: transparent;
  border: none;
  color: #a0a0a0;
  padding: 10px 15px;
  font-size: 0.95rem;
  font-weight: 500;
  cursor: pointer;
  border-radius: 6px;
  transition: background-color 0.3s, color 0.3s;
  text-align: center;
  white-space: nowrap;
}

.toggle-button:hover {
  color: #e0e0e0;
}

.toggle-button.active {
  background-color: #313131;
  color: #ffffff;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.3);
}

.community-leaderboard h4 {
  margin-bottom: 20px;
  color: #ffffff;
  font-size: 1.25rem;
  font-weight: 600;
}

.leaderboard-item {
  background-color: #121212;
  border: 1px solid #1a1a1a;
  border-radius: 8px;
  margin-bottom: 15px;
  overflow: hidden;
}

.leaderboard-item:has(.user-row.current-user) {
  border-color: #4a6cfd;
}

.leaderboard-item:has(.user-row.current-user) .user-row,
.leaderboard-item:has(.user-row.current-user) .goals-row {
  background-color: #1d1d2b;
}

.leaderboard-item-wrapper {
    display: block;
}

.current-user-break-container {
    margin-top: 25px;
    margin-bottom: 0px;
    padding: 5px 0;
    text-align: center;
    border-top: 1px dashed #333;
}

.break-text {
    color: #4A6CFD;
    letter-spacing: 5px;
    background-color: #1e1e1e;
    padding: 0 10px;
    position: relative;
    top: -15px;
}

.leaderboard-item {
    background-color: #121212;
    border: 1px solid #1a1a1a;
    border-radius: 8px;
    margin-bottom: 15px;
    overflow: hidden;
    display: block;
}

.user-row {
  display: grid;
  grid-template-columns: 40px minmax(120px, 1.5fr) repeat(
      5,
      minmax(60px, 100px)
    );
  align-items: center;
  gap: 10px;
  padding: 15px 20px;
}

.goals-row {
  display: grid;
  grid-template-columns: minmax(80px, auto) minmax(150px, 1fr) 1fr auto auto;
  align-items: center;
  gap: 15px;
  padding: 10px 20px 15px;
}

.rank-column {
  font-size: 1.1em;
  font-weight: 700;
  text-align: center;
}
.rank {
  color: #a0a0a0;
}
.medallion {
  font-size: 1.4em;
}
.you-icon {
  color: #4a6cfd;
}
.medallion-1 {
  color: gold;
}
.medallion-2 {
  color: silver;
}
.medallion-3 {
  color: #cd7f32;
}

.username-block {
  display: flex;
  flex-direction: column;
  text-align: left;
}
.username {
  font-weight: 600;
  color: #ffffff;
  font-size: 1.05em;
}
.role {
  font-size: 0.8em;
  color: #a0a0a0;
}

.metric-col {
  display: flex;
  flex-direction: column;
  text-align: right;
  font-size: 0.9em;
}
.metric-label {
  color: #a0a0a0;
  font-size: 0.8em;
  font-weight: 400;
  margin-bottom: 2px;
}
.metric-value {
  font-weight: 700;
  font-size: 1.05em;
  white-space: nowrap;
}

.metrics-wrapper {
    display: contents;
}
.total-savings-val {
  color: #a0a0a0;
}
.monthly-savings-val {
  color: #4ADE80;
}
.returns-val {
  color: #4A6CFD;
}
.savings-rate-val {
  color: #fbbf24;
}

.goals-label {
  grid-column: 1 / 2;
  font-size: 0.85em;
  color: #a0a0a0;
  white-space: nowrap;
}

.goal-progress-container {
  grid-column: 2 / 3;
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 150px;
}
.goal-progress-bar-container {
  height: 8px;
  background-color: #333;
  border-radius: 4px;
  overflow: hidden;
  flex-grow: 1;
}
.goal-progress-bar {
  height: 100%;
  background-color: #4a6cfd;
  border-radius: 4px;
  transition: width 0.5s ease-in-out;
}
.goals-completed-text {
  font-size: 0.85em;
  color: #a0a0a0;
  white-space: nowrap;
  flex-shrink: 0;
}

.view-goals-btn,
.add-friend-small-btn,
.unfriend-btn {
  padding: 5px 12px;
  font-size: 0.75em;
  border-radius: 5px;
  white-space: nowrap;
  cursor: pointer;
  transition: background-color 0.2s, color 0.2s;
  justify-self: end;
  border: 1px solid;
  background-color: transparent;
  font-family: Avenir, Helvetica, Arial, sans-serif;
}

.view-goals-btn {
  grid-column: 5 / 6;
  color: #4A6CFD;
  border-color: #4A6CFD;
}

.add-friend-small-btn {
  grid-column: 4 / 5;
  color: #fbbf24;
  border-color: #fbbf24;
}

.unfriend-btn {
  grid-column: 4 / 5;
  color: #F87171;
  border-color: #F87171;
}

.view-goals-btn:hover {
  background-color: #4A6CFD;
  color: #ffffff;
}
.add-friend-small-btn:hover {
  background-color: #fbbf24;
  color: #1a1a1a;
}
.unfriend-btn:hover {
  background-color: #F87171;
  color: #1a1a1a;
}

@media (max-width: 768px) {
  .performance-hub-container {
    padding: 10px;
  }

  .header {
    flex-direction: column;
    align-items: stretch;
    gap: 15px;
    margin-bottom: 20px;
  }
  
  .title {
    text-align: center;
    margin-right: 0;
  }

  .header-actions {
    justify-content: space-around;
  }

  .view-requests-btn,
  .add-friend-btn {
    font-size: 0.85rem;
    padding: 8px 12px;
    flex-grow: 1;
    text-align: center;
    justify-content: center;
  }

  .subtitle-row {
    flex-direction: column;
    align-items: center;
    gap: 15px;
    margin-bottom: 20px;
  }
  .subtitle {
    text-align: center;
    font-size: 0.9rem;
    width: 100%;
  }

  .community-toggles {
    width: 100%;
    max-width: none;
  }

  .toggle-button {
    font-size: 0.9rem;
    padding: 8px 10px;
  }

  .community-leaderboard h4 {
    font-size: 1.1rem;
    margin-bottom: 15px;
    text-align: center;
  }

  .leaderboard-item .user-row,
  .leaderboard-item .goals-row {
    display: flex;
    flex-direction: column;
    gap: 12px;
    padding: 15px;
    grid-template-columns: none;
    grid-template-rows: none;
    width: 100%;
    box-sizing: border-box;
  }

  .leaderboard-item .user-row {
    align-items: stretch;
  }

  .leaderboard-item .goals-row {
    align-items: stretch;
    padding-top: 10px;
  }

  .leaderboard-item .rank-column {
    display: none;
  }

  .leaderboard-item .username-block {
    width: 100%;
    margin-bottom: 5px;
    text-align: left;
  }

  .leaderboard-item .metrics-wrapper {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 12px;
    width: 100%;
  }
  .leaderboard-item .metric-col {
    text-align: left;
    font-size: 0.85em;
    flex-direction: column;
    align-items: flex-start;
    gap: 2px;
  }

  .leaderboard-item .goals-label {
    text-align: left;
    width: 100%;
    order: 1;
  }

  .leaderboard-item .goal-progress-container {
    width: 100%;
    order: 2;
    margin-bottom: 5px;
  }

  .leaderboard-item .goals-completed-text {
    margin-top: 0;
    margin-bottom: 0;
    text-align: right;
  }

  .leaderboard-item .view-goals-btn,
  .leaderboard-item .add-friend-small-btn,
  .leaderboard-item .unfriend-btn {
    width: 100%;
    justify-content: center;
    text-align: center;
    padding: 10px 15px;
    font-size: 0.85em;
    margin-top: 5px;
    justify-self: auto;
    align-self: auto;
    order: 3;
  }

  .leaderboard-item .add-friend-small-btn {
    order: 4;
  }

  .leaderboard-item .unfriend-btn {
    order: 4;
  }

  .leaderboard-item .view-goals-btn {
    order: 5;
  }
}
</style>