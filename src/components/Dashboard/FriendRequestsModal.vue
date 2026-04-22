<template>
    <div class="modal-backdrop" @click.self="$emit('close')">
    <div class="modal-content">
        <div class="modal-header">
        <h2 class="modal-title">
            <span class="modal-icon">👥</span> Friend Requests & Status
        </h2>
        <button class="close-btn" @click="$emit('close')">×</button>
        </div>

        <div class="modal-body">
        <div v-if="isLoading" class="loading-message">Loading requests...</div>
        
        <div v-else-if="incomingRequests.length === 0 && outgoingRequests.length === 0" class="no-requests-message">
            You have no pending or active friend requests.
        </div>
        
        <div v-if="incomingRequests.length > 0" class="section-container">
            <h4 class="section-title">Incoming Requests ({{ incomingRequests.length }})</h4>
            <div class="request-list">
                <div v-for="request in incomingRequests" :key="request.id" class="request-item incoming">
                    <span class="sender-name">{{ request.senderName }}</span>
                    <div class="actions">
                        <template v-if="request.status === 'pending'">
                            <button class="action-btn accept-btn" @click="handleAction(request, 'accepted')" :disabled="isProcessing">Accept</button>
                            <button class="action-btn reject-btn" @click="handleAction(request, 'rejected')" :disabled="isProcessing">Reject</button>
                        </template>
                        <span v-else :class="['status-badge', request.status]">
                            {{ request.status.toUpperCase() }}
                        </span>
                    </div>
                </div>
            </div>
        </div>

        <div v-if="outgoingRequests.length > 0" class="section-container outgoing-section">
            <h4 class="section-title">Outgoing Requests ({{ outgoingRequests.length }})</h4>
            <div class="request-list">
                <div v-for="request in outgoingRequests" :key="request.id" class="request-item outgoing">
                    <span class="sender-name">To: {{ request.recipientName }}</span>
                    <div class="actions">
                        <span :class="['status-badge', request.status]">
                            {{ request.status === 'pending' ? 'PENDING' : request.status.toUpperCase() }}
                        </span>
                        <button v-if="request.status === 'pending'" class="action-btn cancel-request-btn" @click="handleAction(request, 'cancelled')" :disabled="isProcessing">Cancel</button>
                        <span v-else class="no-action-text">—</span>
                    </div>
                </div>
            </div>
        </div>

        </div>
    </div>
    </div>
</template>

<script>
import { db, auth } from '@/firebase.js';
import {
    collection,
    getDocs,
    doc,
    writeBatch,
    serverTimestamp,
    deleteDoc
} from 'firebase/firestore';
import { toast } from 'vue-sonner'

export default {
    name: 'FriendRequestsModal',
    emits: ['close', 'requests-updated'],
    data() {
        return {
            requests: [],
            isLoading: true,
            isProcessing: false,
            currentUserId: auth.currentUser ? auth.currentUser.uid : null,
            currentUserDisplayName: auth.currentUser ? auth.currentUser.displayName || auth.currentUser.email.split('@')[0] : 'You',
        };
    },
    computed: {
        incomingRequests() {
            return this.requests.filter(r => r.type === 'incoming');
        },
        outgoingRequests() {
            return this.requests.filter(r => r.type === 'outgoing');
        }
    },
    mounted() {
        this.fetchRequests();
    },
    methods: {
        async fetchRequests() {
            this.isLoading = true;
            const user = auth.currentUser;
            if (!user) return;

            try {
                const requestsList = [];
                const requestsRef = collection(db, 'users', user.uid, 'friendRequests');
                const snapshot = await getDocs(requestsRef);

                snapshot.forEach(doc => {
                    if (doc.id === 'placeholder') return;
                    
                    const data = doc.data();

                    requestsList.push({
                        id: doc.id,
                        type: data.type,
                        senderName: data.senderName || 'Anon User',
                        recipientName: data.recipientName || 'Anon User',
                        status: data.status,
                        sentAt: data.createdAt,
                        senderUID: data.senderUID,
                        recipientUID: data.recipientUID,
                    });
                });

                this.requests = requestsList;
                
            } catch (error) {
                console.error("Error fetching friend requests:", error);
            } finally {
                this.isLoading = false;
            }
        },

        async handleAction(request, action) {
            this.isProcessing = true;
            const user = auth.currentUser;
            if (!user) return;

            const isIncoming = request.type === 'incoming';

            const otherUID = request.id;
            
            const batch = writeBatch(db);

            try {
                if (isIncoming) {
                    const myIncomingReqRef = doc(db, 'users', user.uid, 'friendRequests', otherUID);
                    const senderOutgoingReqRef = doc(db, 'users', otherUID, 'friendRequests', user.uid);
                    
                    if (action === 'accepted') {
                        const myFriendRef = doc(db, 'users', user.uid, 'friends', otherUID);
                        const senderFriendRef = doc(db, 'users', otherUID, 'friends', user.uid);

                        batch.set(myFriendRef, {
                            displayName: request.senderName,
                            since: serverTimestamp()
                        });

                        batch.set(senderFriendRef, {
                            displayName: this.currentUserDisplayName,
                            since: serverTimestamp()
                        });

                        batch.delete(myIncomingReqRef);
                        batch.delete(senderOutgoingReqRef);
                        
                    } else if (action === 'rejected') {
                        batch.delete(myIncomingReqRef);
                        batch.delete(senderOutgoingReqRef);
                    } else {
                        return;
                    }
                    
                    await batch.commit();

                } else {
                    if (action !== 'cancelled') return;

                    toast.info('Outgoing friend request cancelled')
                    
                    const recipientIncomingReqRef = doc(db, 'users', otherUID, 'friendRequests', user.uid);
                    await deleteDoc(recipientIncomingReqRef);

                    const myOutgoingReqRef = doc(db, 'users', user.uid, 'friendRequests', otherUID);
                    await deleteDoc(myOutgoingReqRef); 
                }

                await this.fetchRequests(); 
                this.$emit('requests-updated'); 
                
            } catch (error) {
                console.error(`Fatal error processing ${action} request:`, error);
                alert(`Failed to process ${action}. Please check the console.`);
                this.fetchRequests();
            } finally {
                this.isProcessing = false;
            }
        }
    }
}
</script>

<style scoped>
.modal-backdrop {
    position: fixed;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background-color: rgba(0, 0, 0, 0.75);
    display: flex;
    justify-content: center;
    align-items: center;
    z-index: 1001;
}

.modal-content {
    background-color: #1a1a1a;
    border-radius: 12px;
    width: 90%;
    max-width: 450px;
    box-shadow: 0 8px 25px rgba(0, 0, 0, 0.5);
    color: #e0e0e0;
    padding: 0;
}

.modal-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 20px 25px;
    border-bottom: 1px solid #333333;
}

.modal-title {
    font-size: 1.3rem;
    font-weight: 600;
    display: flex;
    align-items: center;
    gap: 10px;
}

.modal-icon {
    font-size: 1.2em;
}

.close-btn {
    background: none;
    border: none;
    color: #a0a0a0;
    font-size: 1.5rem;
    cursor: pointer;
}

.modal-body {
    padding: 25px;
}

.loading-message, .no-requests-message {
    text-align: center;
    color: #a0a0a0;
    padding: 20px;
}

.section-container {
    margin-bottom: 25px;
}

.outgoing-section {
    padding-top: 0;
    margin-top: 0;
}

.outgoing-section:not(:first-child) {
    margin-top: 25px;
    padding-top: 25px;
    border-top: 1px solid #333333;
}

.section-container {
    margin-bottom: 25px;
    margin-top: 0;
}

.section-title {
    font-size: 1.1rem;
    font-weight: 600;
    color: #4A6CFD;
    margin-bottom: 15px;
}

.request-list {
    display: flex;
    flex-direction: column;
    gap: 10px;
}

.request-item {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 12px 15px;
    background-color: #2a2a2a;
    border-radius: 8px;
}

.sender-name {
    font-weight: 600;
    flex-grow: 1;
}

.actions {
    display: flex;
    gap: 10px;
    flex-shrink: 0;
}

.status-badge {
    text-align: center;
    padding: 8px 8px;
    border-radius: 4px;
    font-weight: 700;
    font-size: 0.75em;
    height: 100%;
    display: flex;
    align-items: center;
}

.status-badge.pending {
    background-color: #FBBF24; 
    color: #1a1a1a;
}
.status-badge.accepted {
    background-color: #4ADE80;
    color: #1a1a1a;
}
.status-badge.rejected {
    background-color: #F87171;
    color: #1a1a1a;
}

.status-badge.cancelled {
    background-color: #F87171;
    color: #1a1a1a;
}

.no-action-text {
    color: #a0a0a0;
    font-size: 0.8em;
}

.action-btn {
    padding: 8px 15px;
    border-radius: 6px;
    cursor: pointer;
    font-size: 0.9em;
    font-weight: 500;
    border: none;
    transition: background-color 0.2s;
}

.accept-btn {
    background-color: #4ADE80;
    color: #1a1a1a;
}
.accept-btn:hover {
    background-color: #4ADE80;
}

.reject-btn {
    background-color: #F87171;
    color: #1a1a1a;
}
.reject-btn:hover {
    background-color: #F87171;
}

.cancel-request-btn {
    background-color: #444;
    color: #e0e0e0;
}
.cancel-request-btn:hover {
    background-color: #555;
}
</style>