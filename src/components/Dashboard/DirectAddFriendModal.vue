<template>
    <div class="modal-backdrop" @click.self="$emit('close')">
    <div class="modal-content">
        <div class="modal-header">
        <h2 class="modal-title">
            <span class="modal-icon">👋</span> Confirm Friend Request
        </h2>
        <button class="close-btn" @click="$emit('close')">×</button>
        </div>

        <div class="modal-body">
        <p class="confirmation-text">
              Do you want to send a friend request to **{{ targetUser.username }}**?
        </p>
        <div v-if="errorMessage" class="error-message">{{ errorMessage }}</div>
        </div>
        
        <div class="modal-footer">
            <button class="action-btn cancel-btn" @click="$emit('close')" :disabled="isProcessing">Cancel</button>
            <button class="action-btn send-btn" @click="sendRequest" :disabled="isProcessing">
                <span v-if="isProcessing">Sending...</span>
                <span v-else>Send Request</span>
            </button>
        </div>
    </div>
    </div>
</template>

<script>
import { db, auth } from '@/firebase.js';
import { doc, getDoc, setDoc, serverTimestamp, writeBatch } from 'firebase/firestore'; 
import { toast } from 'vue-sonner'

export default {
    name: 'DirectAddFriendModal',
    emits: ['close', 'request-sent'],
    props: {
        targetUser: {
            type: Object,
            required: true,
            default: () => ({ id: null, username: 'Unknown User' })
        }
    },
    data() {
        return {
            isProcessing: false,
            errorMessage: '',
            currentUserId: auth.currentUser ? auth.currentUser.uid : null,
            currentUserDisplayName: auth.currentUser ? auth.currentUser.displayName || auth.currentUser.email.split('@')[0] : 'You',
        };
    },
    methods: {
        async sendRequest() {
            if (!this.currentUserId || !this.targetUser.id) {
                this.errorMessage = "Error: Invalid user or target ID.";
                return;
            }
            this.isProcessing = true;
            this.errorMessage = '';

            const targetUserId = this.targetUser.id;
            const batch = writeBatch(db);

            try {
                const targetRequestsRef = doc(db, 'users', targetUserId, 'friendRequests', this.currentUserId);
                const targetRequestDoc = await getDoc(targetRequestsRef);
                
                if (targetRequestDoc.exists()) {
                    this.errorMessage = `A request to ${this.targetUser.username} is already pending or processed.`;
                    this.isProcessing = false;
                    return;
                }

                const requestData = {
                    senderUID: this.currentUserId,
                    senderName: this.currentUserDisplayName,
                    recipientName: this.targetUser.username,
                    status: 'pending',
                    sentAt: serverTimestamp(),
                };

                const recipientIncomingRef = doc(db, 'users', targetUserId, 'friendRequests', this.currentUserId);
                batch.set(recipientIncomingRef, { 
                    ...requestData, 
                    type: 'incoming' 
                });

                const senderOutgoingRef = doc(db, 'users', this.currentUserId, 'friendRequests', targetUserId);
                batch.set(senderOutgoingRef, {
                    ...requestData,
                    type: 'outgoing'
                });

                await batch.commit();

                toast.success(`Friend request sent to ${this.targetUser.username}!`, {
                    description: 'You can view your outgoing friend requests under View Friend Requests',
                })

                this.$emit('request-sent'); 

            } catch (error) {
                console.error("Error sending direct friend request (BATCH FAILED):", error);
                this.errorMessage = `Failed to send request: ${error.message}`;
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
    z-index: 1002;
}

.modal-content {
    background-color: #1a1a1a;
    border-radius: 12px;
    width: 90%;
    max-width: 350px;
    box-shadow: 0 8px 25px rgba(0, 0, 0, 0.5);
    color: #e0e0e0;
    padding: 0;
}

.modal-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 15px 25px;
    border-bottom: 1px solid #333333;
}

.modal-title {
    font-size: 1.2rem;
    font-weight: 600;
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

.confirmation-text {
    font-size: 1rem;
    margin-bottom: 15px;
    text-align: center;
}

.modal-footer {
    display: flex;
    justify-content: flex-end;
    gap: 10px;
    padding: 15px 25px;
    border-top: 1px solid #333333;
}

.action-btn {
    padding: 10px 18px;
    border-radius: 6px;
    cursor: pointer;
    font-size: 0.9em;
    font-weight: 600;
    border: none;
    transition: background-color 0.2s;
}

.cancel-btn {
    background-color: #333;
    color: #e0e0e0;
}
.cancel-btn:hover {
    background-color: #444;
}

.send-btn {
    background-color: #4A6CFD; 
    color: #1a1a1a;
}
.send-btn:hover {
    background-color: #3b5bd5;
}

.error-message {
    color: #F87171;
    background-color: #381a1a;
    padding: 10px;
    border-radius: 4px;
    font-size: 0.9em;
    text-align: center;
    margin-top: 15px;
}
</style>