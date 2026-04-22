<template>
  <div class="username-setup-wrapper">
    <div class="form-card">
      <h2>Welcome!</h2>
      <p class="subtitle">Just one more step to secure your unique identity.</p>
      
      <form @submit.prevent="saveUsername">
        <div class="input-group">
          <label for="username">Display Name</label>
          <input 
            type="text" 
            id="username" 
            v-model="username" 
            placeholder="Your unique display name" 
            :maxlength="MAX_NAME_LENGTH"
            required
            :disabled="isLoading"
          >
          <p class="name-requirements">
            {{ MIN_NAME_LENGTH }}-{{ MAX_NAME_LENGTH }} characters. Lowercase letters, numbers, and underscores only.
          </p>
        </div>

        <div v-if="error" class="error-message">{{ error }}</div>
        <div v-if="success" class="success-message">{{ success }}</div>

        <button
          type="submit"
          class="submit-btn"
          :disabled="isLoading || username.length < MIN_NAME_LENGTH"
        >
          {{ isLoading ? 'Processing...' : 'Set Username' }}
        </button>
      </form>
    </div>
  </div>
</template>

<script>
import { auth, db } from '@/firebase.js';
import { doc, getDoc, setDoc, writeBatch, serverTimestamp } from 'firebase/firestore';
import { updateProfile } from 'firebase/auth';

export default {
  name: 'UsernameSetup',
  data() {
    return {
      username: '',
      error: '',
      success: '',
      isLoading: false,
      
      MIN_NAME_LENGTH: 4,
      MAX_NAME_LENGTH: 20,
      RESERVED_NAMES: ['admin', 'administrator', 'support', 'help', 'system', 'root', 'heygold', 'HeyGold'], 
    };
  },
  
  methods: {
    _validateDisplayName(displayName) {
      const name = displayName.trim().toLowerCase();
      
      if (name.length < this.MIN_NAME_LENGTH || name.length > this.MAX_NAME_LENGTH) {
          return `Username must be between ${this.MIN_NAME_LENGTH} and ${this.MAX_NAME_LENGTH} characters.`;
      }

      const strictRegex = /^[a-z0-9_]+$/;
      if (!strictRegex.test(name)) {
          return "Username can only contain lowercase letters, numbers, and underscores (_).";
      }

      if (this.RESERVED_NAMES.includes(name)) {
          return `"${displayName}" is a reserved name and cannot be used.`;
      }
      return null;
    },

    async _isDisplayNameUnique(displayName) {
      try {
        const finalName = displayName.trim().toLowerCase(); 
        const usernameRef = doc(db, "usernames", finalName);
        const docSnap = await getDoc(usernameRef);
        return !docSnap.exists();
      } catch (e) {
        console.error("Error checking display name uniqueness:", e);
        this.error = "A server error prevented checking name availability.";
        return false;
      }
    },

    async _initializeUserProfile(user, displayName) {
      const batch = writeBatch(db);
      const userRef = doc(db, "users", user.uid);

      batch.set(userRef, {
          displayName: displayName,
          email: user.email,
          monthlyIncome: 0,
          isSetupComplete: false,
          createdAt: serverTimestamp()
      }, { merge: true });

      const requestsRef = doc(db, "users", user.uid, "friendRequests", "placeholder");
      batch.set(requestsRef, { initialized: true });
      const friendsRef = doc(db, "users", user.uid, "friends", "placeholder");
      batch.set(friendsRef, { initialized: true });

      await batch.commit();
    },

    async saveUsername() {
      this.error = '';
      this.success = '';
      this.isLoading = true;

      const user = auth.currentUser;
      if (!user) {
        this.$router.push({ name: 'Auth' });
        return;
      }

      const finalName = this.username.trim().toLowerCase();
      
      const validationError = this._validateDisplayName(finalName);
      if (validationError) {
        this.error = validationError;
        this.isLoading = false;
        return;
      }

      try {
        const isUnique = await this._isDisplayNameUnique(finalName);
        if (!isUnique) {
          this.error = `The username "${finalName}" is already taken.`;
          this.isLoading = false;
          return;
        }

        const usernameRef = doc(db, 'usernames', finalName);
        await setDoc(usernameRef, { 
            uid: user.uid, 
            createdAt: serverTimestamp() 
        });

        await updateProfile(user, {
          displayName: finalName
        });

        await this._initializeUserProfile(user, finalName);
        
        this.success = 'Username saved! Redirecting to profile setup...';

        this.$router.push({ name: 'ProfileSetup' });

      } catch (e) {
        console.error("Username setup failed:", e);
        this.error = 'Failed to save username. Please check your network and try again.';
      } finally {
        this.isLoading = false;
      }
    }
  }
}
</script>

<style scoped>
.username-setup-wrapper {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 100vh;
  background-color: #121212;
  padding: 20px;
}

.form-card {
  background-color: #1E1E1E;
  padding: 40px;
  border-radius: 12px;
  width: 100%;
  max-width: 450px;
  color: #E0E0E0;
  text-align: center;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.5);
}

h2 {
  font-size: 1.8rem;
  font-weight: 700;
  margin-bottom: 8px;
  color: #4A6CFD;
}

.subtitle {
  color: #A0A0A0;
  margin-bottom: 30px;
  font-size: 1rem;
}

.input-group {
  text-align: left;
  margin-bottom: 25px;
}

.input-group label {
  display: block;
  margin-bottom: 8px;
  font-size: 1rem;
  font-weight: 500;
}

.input-group input {
  width: 100%;
  padding: 14px;
  background-color: #2a2a2a;
  border: 1px solid #444;
  border-radius: 8px;
  color: #FFFFFF;
  font-size: 1.1rem;
  box-sizing: border-box;
  transition: border-color 0.3s;
}

.input-group input:focus {
  border-color: #4A6CFD;
  outline: none;
}

.name-requirements {
  font-size: 0.85rem;
  color: #A0A0A0;
  margin-top: 8px;
}

.error-message {
  color: #F87171;
  background-color: rgba(255, 82, 82, 0.1);
  padding: 10px;
  border-radius: 6px;
  margin-bottom: 20px;
  text-align: center;
  font-size: 0.9rem;
  font-weight: 500;
}

.success-message {
  color: #4ADE80;
  background-color: rgba(76, 175, 80, 0.1);
  padding: 10px;
  border-radius: 6px;
  margin-bottom: 20px;
  text-align: center;
  font-size: 0.9rem;
  font-weight: 500;
}

.submit-btn {
  width: 100%;
  padding: 16px;
  background-color: #4A6CFD;
  color: #FFFFFF;
  border: none;
  border-radius: 8px;
  font-size: 1.1rem;
  font-weight: bold;
  cursor: pointer;
  margin-top: 10px;
  transition: background-color 0.3s, opacity 0.3s;
}

.submit-btn:hover:not(:disabled) {
  background-color: #4A6CFD;
}

.submit-btn:disabled {
  background-color: #4A6CFD;
  opacity: 0.6;
  cursor: not-allowed;
}
</style>