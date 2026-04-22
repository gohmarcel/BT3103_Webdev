<template>
  <div class="form-wrapper">
    <h2>Get Started</h2>
    <p class="subtitle">Join thousands building their financial future</p>

    <div class="toggle-buttons">
      <button :class="{ active: isSignInMode }" @click="setMode(true)">Sign In</button>
      <button :class="{ active: !isSignInMode }" @click="setMode(false)">Sign Up</button>
    </div>

    <form @submit.prevent="handleAuth">
      
      <div class="input-group" v-if="!isSignInMode">
        <label for="displayName">Display Name</label>
        <input 
          type="text" 
          id="displayName" 
          v-model="displayName" 
          autocomplete="username"
          placeholder="Your unique display name" 
          required 
          :maxlength="MAX_NAME_LENGTH"
        >
        <p class="password-requirements">
          {{ MIN_NAME_LENGTH }}-{{ MAX_NAME_LENGTH }} characters. Letters, numbers, and underscores only.
        </p>
      </div>

      
      <div class="input-group">
        <label for="email">Email</label>
        <input 
          type="email" 
          id="email" 
          v-model="email" 
          autocomplete="email"
          placeholder="your@email.com" 
          required>
      </div>

      
      <div class="input-group">
        <label for="password">Password</label>
        <div class="password-input-wrapper">
          <input 
            :type="passwordFieldType" 
            id="password" v-model="password" 
            :placeholder="isSignInMode ? 'Enter your password' : 'Create a strong password'" 
            required
            :autocomplete="isSignInMode ? 'current-password' : 'new-password'">
          <span class="password-toggle" @click="togglePasswordVisibility">
            <img v-if="passwordFieldType === 'password'" :src="nosee" alt="Show password">
            <img v-else :src="see" alt="Hide password">
          </span>
        </div>
        <p v-if="!isSignInMode" class="password-requirements">12+ characters, 1 uppercase, 1 lowercase, 1 number</p>
      </div>

      
      <div class="input-group" v-if="!isSignInMode">
        <label for="confirmPassword">Confirm Password</label>
        <input 
          :type="passwordFieldType" 
          id="confirmPassword" 
          v-model="confirmPassword" 
          placeholder="Confirm your password" 
          autocomplete="new-password"
          required>
      </div>
      
      <div v-if="errorMessage" class="error-message">{{ errorMessage }}</div>

      <button type="submit" class="submit-btn" :disabled="isLoading">
        {{ isLoading ? 'Processing...' : (isSignInMode ? 'Sign In' : 'Create Account') }}
      </button>

      <div class="divider">OR</div>

      <button @click="signInWithGoogle" :disabled="isLoading" class="google-signin-btn">
        <img :src="googleLogo" alt="Google Logo" class="google-logo">
        <div v-if="isSignInMode"> Sign In with Google </div>
        <div v-if="!isSignInMode"> Sign Up with Google </div>
      </button>
      
      <div class="form-links">
        <a v-if="isSignInMode" href="#" @click.prevent="requestPasswordReset" class="forgot-password">Forgot your password?</a>
        <p v-if="isSignInMode">Don't have an account? <a href="#" @click.prevent="setMode(false)">Sign up instead!</a></p>
        <p v-else>Already have an account? <a href="#" @click.prevent="setMode(true)">Sign in instead!</a></p>
      </div>
    </form>
  </div>
</template>

<script>
import { auth, db } from '@/firebase.js'; 
import { 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword,
  updateProfile,
  sendPasswordResetEmail,
  GoogleAuthProvider, 
  signInWithPopup
} from "firebase/auth";
import { doc, writeBatch, serverTimestamp, getDoc, setDoc } from "firebase/firestore";
import googleLogo from '@/assets/google.png';
import nosee from '@/assets/nosee.png';
import see from '@/assets/see.png';

export default {
  name: 'AuthForm',
  data() {
    return {
      isSignInMode: true,
      displayName: '',
      email: '',
      password: '',
      confirmPassword: '',
      passwordFieldType: 'password',
      errorMessage: '', 
      isLoading: false, 
      googleLogo: googleLogo,
      nosee: nosee,
      see: see,
      MIN_NAME_LENGTH: 4,
      MAX_NAME_LENGTH: 20,
      RESERVED_NAMES: ['admin', 'administrator', 'support', 'help', 'system', 'root', 'heygold', 'HeyGold'], 
    }
  },
  methods: {
    setMode(isSignIn) {
      this.isSignInMode = isSignIn;
      this.displayName = '';
      this.email = '';
      this.password = '';
      this.confirmPassword = '';
      this.errorMessage = '';
    },
    togglePasswordVisibility() {
      this.passwordFieldType = this.passwordFieldType === 'password' ? 'text' : 'password';
    },
    handleAuth() {
      this.errorMessage = '';
      this.isLoading = true;

      if (this.isSignInMode) {
        this.signIn();
      } else {
        this.signUp();
      }
    },
    async signIn() {
      try {
        const userCredential = await signInWithEmailAndPassword(auth, this.email, this.password);
        console.log('Successfully signed in:', userCredential.user);
        this.$router.push('/dashboard'); 
      } catch (error) {
        this.errorMessage = this.getFriendlyErrorMessage(error.code);
        console.error("Sign-in error:", error.code);
      } finally {
        this.isLoading = false;
      }
    },

    async signUp() {
      if (this.password !== this.confirmPassword) {
        this.errorMessage = "Passwords do not match.";
        this.isLoading = false;
        return;
      }
      
      const finalName = this.displayName.trim().toLowerCase();

      const validationError = this._validateDisplayName(finalName);
      if (validationError) {
          this.errorMessage = validationError;
          this.isLoading = false;
          return;
      }

      const isUnique = await this._isDisplayNameUnique(finalName);
      if (!isUnique) {
          this.errorMessage = `The display name "${finalName}" is already taken. Please choose another.`;
          this.isLoading = false;
          return;
      }

      try {
        const userCredential = await createUserWithEmailAndPassword(auth, this.email, this.password);
        const user = userCredential.user;

        const usernameRef = doc(db, 'usernames', finalName);
        await setDoc(usernameRef, { 
            uid: user.uid, 
            createdAt: serverTimestamp() 
        });

        await updateProfile(user, {
          displayName: finalName
        });
        await this._initializeUserProfile(user, finalName, true); 

        this.$router.push('/dashboard'); 
      } catch (error) {
        this.errorMessage = this.getFriendlyErrorMessage(error.code) || 'An unexpected error occurred during account creation.';
        console.error("Sign-up error:", error);
        
      } finally {
        this.isLoading = false;
      }
    },

    getFriendlyErrorMessage(errorCode) {
        switch (errorCode) {
            case 'auth/invalid-email':
                return 'Please enter a valid email address.';
            case 'auth/user-not-found':
            case 'auth/wrong-password':
            case 'auth/invalid-credential':
                return 'Invalid email or password.';
            case 'auth/email-already-in-use':
                return 'This email address is already in use.';
            case 'auth/weak-password':
                return 'Password should be at least 6 characters long.';
            default:
                return 'An unexpected error occurred. Please try again.';
        }
    },

    async requestPasswordReset() {
      this.errorMessage = '';
      if (!this.email) {
          this.errorMessage = "Please enter your email in the field above first.";
          return;
      }
      
      this.isLoading = true;

      try {
          await sendPasswordResetEmail(auth, this.email);
          this.errorMessage = `Password reset email sent to ${this.email}. Check your inbox!`;
          this.email = '';
          this.password = '';
      } catch (error) {
          this.errorMessage = this.getFriendlyErrorMessage(error.code) || 'Failed to send reset email. Please verify your address.';
          console.error("Password reset error:", error.code);
      } finally {
          this.isLoading = false;
      }
    },

    async signInWithGoogle() {
      this.errorMessage = '';
      this.isLoading = true;
      try {
            const provider = new GoogleAuthProvider();
            const result = await signInWithPopup(auth, provider); 
            console.log('Successfully signed in with Google Popup:', result.user);

            this.$router.push('/dashboard');

        } catch (error) {
            if (error.code !== 'auth/popup-closed-by-user') {
              this.errorMessage = this.getFriendlyErrorMessage(error.code) || 'Google Sign-In failed. Please try again.';
              console.error("Google Sign-in error:", error);
            }
        } finally {
            this.isLoading = false;
        }
    },

    async _initializeUserProfile(user, displayName) {
      const batch = writeBatch(db);
      const userRef = doc(db, "users", user.uid);

      batch.set(userRef, {
          displayName: displayName || user.displayName || 'New User', 
          email: user.email,
          monthlyIncome: 0,
          monthlyExpenditure: 0, 
          age: 0,
          retirementAge: 0,
          isSetupComplete: false, 
          privacySetting: 'public',
          createdAt: serverTimestamp() 
      });

      const requestsRef = doc(db, "users", user.uid, "friendRequests", "placeholder");
      batch.set(requestsRef, { initialized: true });
      const friendsRef = doc(db, "users", user.uid, "friends", "placeholder");
      batch.set(friendsRef, { initialized: true });

      await batch.commit();
      console.log('Firestore profile initialized for:', user.uid);
    },

    _validateDisplayName(displayName) {
      const name = displayName.trim().toLowerCase();
      
      if (name.length < this.MIN_NAME_LENGTH || name.length > this.MAX_NAME_LENGTH) {
          return `Display name must be between ${this.MIN_NAME_LENGTH} and ${this.MAX_NAME_LENGTH} characters.`;
      }

      const strictRegex = /^[a-z0-9_]+$/; 
      if (!strictRegex.test(name)) {
          return "Display name can only contain lowercase letters, numbers, and underscores (_).";
      }

      if (this.RESERVED_NAMES.includes(name)) {
          return `"${displayName}" is a reserved name and cannot be used.`;
      }
      
      return null;
    },

    // Checks separate, publicly readable 'usernames' collection
    async _isDisplayNameUnique(displayName) {
      try {
        const finalName = displayName.trim().toLowerCase(); 
        const usernameRef = doc(db, "usernames", finalName);
        
        const docSnap = await getDoc(usernameRef);
        
        return !docSnap.exists();
      } catch (error) {
        console.error("Error checking display name uniqueness:", error);
        this.errorMessage = "A server error prevented checking name availability.";
        return false; 
      }
    }
  }
}
</script>

<style scoped>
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

.submit-btn:disabled {
  background-color: #3859e0;
  opacity: 0.7;
  cursor: not-allowed;
}

.form-wrapper {
  background-color: #1E1E1E;
  padding: 32px;
  border-radius: 12px;
  width: 100%;
  max-width: 400px;
  color: #E0E0E0;
  text-align: center;
}

h2 {
  font-size: 1.5rem;
  font-weight: 600;
  margin-bottom: 8px;
}

.subtitle {
  color: #A0A0A0;
  margin-bottom: 24px;
}

.toggle-buttons {
  display: flex;
  background-color: #2a2a2a;
  border-radius: 8px;
  padding: 4px;
  margin-bottom: 24px;
}

.toggle-buttons button {
  flex: 1;
  padding: 10px;
  border: none;
  background-color: transparent;
  color: #A0A0A0;
  border-radius: 6px;
  cursor: pointer;
  font-weight: 500;
  transition: background-color 0.3s, color 0.3s;
}

.toggle-buttons button.active {
  background-color: #3a3a3a;
  color: #FFFFFF;
}

.input-group {
  text-align: left;
  margin-bottom: 20px;
}

.input-group label {
  display: block;
  margin-bottom: 8px;
  font-size: 0.9rem;
  font-weight: 500;
}

.input-group input {
  width: 100%;
  padding: 12px;
  background-color: #2a2a2a;
  border: 1px solid #444;
  border-radius: 6px;
  color: #E0E0E0;
  font-size: 1rem;
  box-sizing: border-box;
}

.input-group input::placeholder {
  color: #777;
}

.password-input-wrapper {
  position: relative;
  display: flex;
  align-items: center;
}

.password-input-wrapper input {
  padding-right: 40px;
}

.password-toggle {
  position: absolute;
  right: 12px;
  cursor: pointer;
  display: flex;
  align-items: center;
  height: 100%;
  top: 0;
}

.password-toggle img {
  width: 18px; 
  height: 18px;
  filter: invert(50%) sepia(0%) saturate(0%) hue-rotate(180deg) brightness(150%) contrast(80%); 
}

.password-requirements {
  font-size: 0.8rem;
  color: #A0A0A0;
  margin-top: 8px;
  text-align: left;
}

.submit-btn {
  width: 100%;
  padding: 14px;
  background-color: #4A6CFD;
  color: #FFFFFF;
  border: none;
  border-radius: 6px;
  font-size: 1rem;
  font-weight: bold;
  cursor: pointer;
  margin-top: 10px;
  transition: background-color 0.3s;
}

.submit-btn:hover {
  background-color: #3859e0;
}

.form-links {
  margin-top: 24px;
  font-size: 0.9rem;
  color: #A0A0A0;
}

.form-links a {
  color: #4A6CFD;
  text-decoration: none;
  font-weight: 500;
}

.form-links a.forgot-password {
  display: block;
  margin-bottom: 16px;
}

.google-signin-btn {
    width: 100%;
    padding: 12px;
    background-color: #FFFFFF;
    color: #1E1E1E;
    border: 1px solid #444;
    border-radius: 6px;
    font-size: 1rem;
    font-weight: 600;
    cursor: pointer;
    margin-bottom: 20px;
    transition: background-color 0.3s;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 10px;
}

.google-signin-btn:hover {
    background-color: #f0f0f0;
}

.google-logo {
    width: 24px;
    height: 24px;
    object-fit: contain;
}

.divider {
    display: flex;
    align-items: center;
    text-align: center;
    color: #A0A0A0;
    font-size: 0.85rem;
    margin-top: 20px;
    margin-bottom: 20px;
}

.divider::before,
.divider::after {
    content: '';
    flex: 1;
    border-bottom: 1px solid #3a3a3a;
}

.divider:not(:empty)::before {
    margin-right: 1em;
}

.divider:not(:empty)::after {
    margin-left: 1em;
}

@media (max-width: 768px) {
  .form-wrapper {
  background-color: #1E1E1E;
  padding: 10px;
  border-radius: 12px;
  width: 100%;
  max-width: 400px;
  color: #E0E0E0;
  text-align: center;
}
}
</style>
