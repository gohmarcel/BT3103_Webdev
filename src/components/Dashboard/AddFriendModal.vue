<template>
    <div class="modal-backdrop" @click.self="$emit('close')">
    <div class="modal-content">
        <div class="modal-header">
        <h2 class="modal-title">
            <span class="modal-icon">👤</span> Add Friend
        </h2>
        <button class="close-btn" @click="$emit('close')">×</button>
        </div>

        <div class="modal-body">
        <div class="search-mode-toggle">
            <button :class="['toggle-btn', { active: searchMode === 'email' }]" @click="setSearchMode('email')">Send request by Email</button>
            <button :class="['toggle-btn', { active: searchMode === 'username' }]" @click="setSearchMode('username')">Send request by Username</button>
        </div>

        <span class="label">{{ labelText }}</span>
        <div class="input-wrapper">
            <span class="email-icon">{{ iconText }}</span>
            <input type="text" v-model="searchValue" :placeholder="placeholderText" class="email-input"
            />
        </div>

        <div v-if="errorMessage" class="error-message">{{ errorMessage }}</div>
        <div v-else-if="successMessage" class="success-message">{{ successMessage }}</div>
        </div>

        <div class="modal-footer">
        <button class="action-btn cancel-btn" @click="$emit('close')" :disabled="isSending">Cancel</button>

        <button class="action-btn send-btn" @click="sendRequest" :disabled="isSending || !searchValue">
            <span v-if="isSending">Sending...</span>
            <span v-else>
                <span class="send-icon">👤</span> Send Request
            </span>
        </button>
        </div>
    </div>
    </div>
</template>

<script>
import { db, auth } from '@/firebase.js';
import { collection, query, where, getDocs, getDoc, doc, setDoc, serverTimestamp, writeBatch } from 'firebase/firestore';
import { toast } from 'vue-sonner'

export default {
    name: 'AddFriendModal',
    emits: ['close', 'request-sent'],
    data() {
        return {
            searchMode: 'email', 
            searchValue: '',
            errorMessage: '',
            successMessage: '',
            isSending: false,
        };
    },
    computed: {
        labelText() {
            return this.searchMode === 'email' ? "Friend's Email Address" : "Friend's Username";
        },
        placeholderText() {
            return this.searchMode === 'email' ? "friend@example.com" : "friend_username";
        },
        iconText() {
            return this.searchMode === 'email' ? '✉️' : '👤';
        }
    },
    methods: {
        setSearchMode(mode) {
            this.searchMode = mode;
            this.searchValue = ''; // Clear input when switching mode
            this.errorMessage = '';
            this.successMessage = '';
        },
        async sendRequest() {
            this.isSending = true;
            this.errorMessage = '';
            this.successMessage = '';

            const sender = auth.currentUser;
            if (!sender) {
                this.errorMessage = "You must be logged in.";
                this.isSending = false;
                return;
            }

            const queryField = this.searchMode === 'email' ? 'email' : 'displayName';
            const queryValue = this.searchValue.trim();
            
            if (sender.email.toLowerCase() === queryValue.toLowerCase() || 
                (sender.displayName && sender.displayName.toLowerCase() === queryValue.toLowerCase())) 
            {
                this.errorMessage = "You cannot send a friend request to yourself.";
                this.isSending = false;
                return;
            }

            try {
                const usersRef = collection(db, 'users');
                const q = query(usersRef, where(queryField, '==', queryValue));
                const recipientSnapshot = await getDocs(q);

                if (recipientSnapshot.empty) {
                    this.errorMessage = `User not found by ${this.searchMode}.`;
                    this.isSending = false;
                    return;
                }
                
                const recipientDoc = recipientSnapshot.docs[0];
                const recipientUID = recipientDoc.id;
                const recipientDisplayName = recipientDoc.data().displayName;

                const senderFriendsRef = doc(db, 'users', sender.uid, 'friends', recipientUID);
                const senderFriendsSnap = await getDoc(senderFriendsRef);
                
                const recipientIncomingReqRef = doc(db, 'users', recipientUID, 'friendRequests', sender.uid);
                const recipientIncomingReqSnap = await getDoc(recipientIncomingReqRef);
                
                if (senderFriendsSnap.exists()) {
                    this.errorMessage = `${recipientDisplayName} is already your friend!`;
                    this.isSending = false;
                    return;
                }
                if (recipientIncomingReqSnap.exists()) {
                    this.errorMessage = `A request already exists with ${recipientDisplayName}.`;
                    this.isSending = false;
                    return;
                }

                const batch = writeBatch(db);
                const requestData = {
                    senderUID: sender.uid,
                    senderName: sender.displayName || sender.email,
                    recipientName: recipientDisplayName,
                    status: 'pending',
                    createdAt: serverTimestamp(),
                };

                const senderRequestRef = doc(db, 'users', sender.uid, 'friendRequests', recipientUID);
                batch.set(senderRequestRef, { ...requestData, type: 'outgoing' });

                const recipientRequestRef = doc(db, 'users', recipientUID, 'friendRequests', sender.uid);
                batch.set(recipientRequestRef, { ...requestData, type: 'incoming' });

                await batch.commit();

                toast.success(`Friend request sent to ${recipientDisplayName}!`, {
                    description: 'You can view your outgoing friend requests under View Friend Requests',
                })
                this.searchValue = '';
                this.$emit('request-sent');
                
                setTimeout(() => this.$emit('close'), 1500);

            } catch (error) {
                console.error("Error sending friend request:", error);
                this.errorMessage = "An unexpected error occurred. Please check your console.";
            } finally {
                this.isSending = false;
            }
        },
    }
};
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
    padding: 15px 25px;
    border-bottom: 1px solid #333333;
}

.modal-title {
    font-size: 1.2rem;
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

.search-mode-toggle {
    display: flex;
    background-color: #2a2a2a;
    border-radius: 8px;
    padding: 3px;
    margin-bottom: 20px;
}

.toggle-btn {
    flex: 1;
    padding: 8px 12px;
    border: none;
    background-color: transparent;
    color: #a0a0a0;
    border-radius: 6px;
    cursor: pointer;
    font-size: 0.85rem;
    font-weight: 500;
    transition: background-color 0.3s, color 0.3s;
}

.toggle-btn.active {
    background-color: #4A6CFD;
    color: #FFFFFF;
}

.label {
    display: block;
    margin-bottom: 8px;
    font-size: 0.9em;
    font-weight: 500;
    color: #a0a0a0;
}

.input-wrapper {
    display: flex;
    align-items: center;
    background-color: #2a2a2a;
    border-radius: 8px;
    padding: 10px 15px;
    border: 1px solid #3a3a3a;
}

.email-icon {
    margin-right: 10px;
    color: #4A6CFD;
}

.email-input {
    flex-grow: 1;
    background: none;
    border: none;
    color: #e0e0e0;
    font-size: 1em;
    outline: none;
}

.email-input::placeholder {
    color: #666;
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

.success-message {
    color: #34D399;
    background-color: #243828;
    padding: 10px;
    border-radius: 4px;
    font-size: 0.9em;
    text-align: center;
    margin-top: 15px;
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
    color: #FFFFFF;
    border: none;
    min-width: 150px; 
}
.send-btn:hover:not(:disabled) {
    background-color: #3b5bd5;
}
.send-btn:disabled {
    opacity: 0.6;
    cursor: not-allowed;
}
.send-btn span {
    display: flex;
    align-items: center;
    gap: 5px;
    justify-content: center;
}
.send-icon {
    font-size: 1.1em;
}
</style>