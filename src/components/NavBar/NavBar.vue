<template>
  <header :class="['navbar-container', { 'auth-mode': isAuthRoute }]">
    
    <div class="navbar-left">
      <router-link to="/dashboard" class="brand-link">
        <img :src="heyGoldLogo" alt="HeyGold Logo" class="logo-img" />
        <div class="brand-text">
          <span class="app-name">HeyGold</span>
          <span class="tagline">Smart Investment Goals</span>
        </div>
      </router-link>
    </div>
    
    <nav class="navbar-right" v-if="!isAuthRoute">
      
      <router-link to="/goalsetup" class="nav-item btn-ghost desktop-only-link">
        <span class="icon-text">🎯</span> Edit Goals
      </router-link>
      
      <router-link to="/profilesetup" class="nav-item btn-ghost desktop-only-link">
        <span class="icon-text">👤</span> Edit Profile
      </router-link>
      
      <div class="account-dropdown-wrapper">
        <button class="nav-icon-btn btn-ghost" @click="toggleMenu">
          <img :src="userPhotoURL" alt="Profile" class="icon-img" />
        </button>

        <div v-if="isMenuOpen" class="dropdown-menu">
          <div class="welcome-section">
            <div class="dropdown-user-email">{{ email }}</div>
            <div class="dropdown-user-name">Hi, {{ username }}!</div>
          </div>

          <div class="menu-actions-row mobile-only-link">
            <router-link to="/goalsetup" class="nav-item btn-ghost mobile-only-link">
              <span class="icon-text">Edit Goals</span>
            </router-link>
        
            <router-link to="/profilesetup" class="nav-item btn-ghost mobile-only-link">
              <span class="icon-text">Edit Profile</span>
            </router-link>
          </div>

          <div class="menu-separator mobile-only-link"></div>

          <div class="menu-section">
            <span class="section-title">Privacy Setting</span>
            <div class="privacy-options">
                <button
                  v-for="option in privacyOptions"
                  :key="option.value"
                  :class="['privacy-btn', { active: userPrivacy === option.value }]"
                  @click="setUserPrivacy(option.value)">
                  {{ option.label }}
                </button>
            </div>
          </div>
          
          <button class="menu-item" @click="resetPassword">Reset Password</button>
          <button class="menu-item sign-out-btn" @click="handleSignOut">Sign Out</button>
        </div>
      </div>
    </nav>
  </header>
</template>

<script>
import { auth, db } from '@/firebase.js';
import { signOut, sendPasswordResetEmail, getAuth, onAuthStateChanged } from "firebase/auth";
import { doc, updateDoc, getDoc, collection, query, where, getDocs} from 'firebase/firestore';
import heyGoldLogo from '@/assets/heygoldlogo.png';
import defaultpic from '@/assets/defaultpic.png';
import { toast } from 'vue-sonner';

export default {
  name: 'NavBar',
  data() {
    return {
      isMenuOpen: false,
      userPrivacy: 'public', //initialise as public
      privacyOptions: [
        { label: 'Public', value: 'public' },
        { label: 'Friends Only', value: 'friends' },
        { label: 'Private', value: 'private' },
      ],
      userPhotoURL: defaultpic,
      username: '',
      email: '',
      heyGoldLogo: heyGoldLogo,
      defaultpic: defaultpic
    };
  },
  computed: {
      isAuthRoute() {
          return this.$route.path.includes('/auth') || this.$route.path.includes('/username');
      }
  },
  mounted() {
    onAuthStateChanged(auth, (user) => {
        if (user) {
            this.email = user.email || '';
            this.fetchPrivacySetting();
            this.fetchUsername();
        } else {
            this.userPrivacy = 'public';
            this.username = '';
            this.email = '';
        }
    });
    
    document.addEventListener('click', this.closeMenuOnClickOutside);
  },
  beforeUnmount() {
    document.removeEventListener('click', this.closeMenuOnClickOutside);
  },
  methods: {
    async fetchUsername() {
      const user = auth.currentUser;
      if (!user) return;
      
      try {
          const q = query(collection(db, 'usernames'), where('uid', '==', user.uid));

          const usernameSnapshot = await getDocs(q);

          if (usernameSnapshot.empty) {
              console.warn("User has no unique username doc, using fallback.");
              this.username = user.displayName || 'User';
          } else {
              this.username = usernameSnapshot.docs[0].id;
          }

      } catch (error) {
          console.error("Error fetching username:", error);
          this.username = user.displayName || 'User';
      }
    },
    async fetchPrivacySetting() {
      const user = auth.currentUser;
      if (!user) return;

      try {
          const userRef = doc(db, 'users', user.uid);
          const docSnap = await getDoc(userRef);

          if (docSnap.exists()) {
              const data = docSnap.data();
              
              this.userPrivacy = data.privacySetting || 'public';

          } else {
              await this.updatePrivacyInDb('public');
              this.userPrivacy = 'public';
          }
      } catch (error) {
          this.userPrivacy = 'public';
      }
    },
    
    async updatePrivacyInDb(setting) {
      const user = auth.currentUser;
      if (!user) return;
      try {
        await updateDoc(doc(db, 'users', user.uid), {
          privacySetting: setting
        });
      } catch (error) {
        console.error("Error saving privacy setting:", error);
      }
    },
    
    async setUserPrivacy(setting) {
      this.userPrivacy = setting;
      
      await this.updatePrivacyInDb(setting);

      console.log(`Privacy Toggle set to: ${setting}. Firebase updated.`);
      toast.success(`Privacy Toggle set to: ${setting}`, {
        description: 'You can edit your privacy setting anytime',
      })
    },
    
    toggleMenu() {
      this.isMenuOpen = !this.isMenuOpen;
    },
    closeMenuOnClickOutside(event) {
      const dropdownWrapper = this.$el.querySelector('.account-dropdown-wrapper');
      
      if (this.isMenuOpen && dropdownWrapper && !dropdownWrapper.contains(event.target)) {
        this.isMenuOpen = false;
      }
    },
    async handleSignOut() {
      try {
        await signOut(auth);
        this.isMenuOpen = false;
        this.$router.push('/auth');
      } catch (error) {
        console.error("Sign out error:", error);
        alert("Failed to sign out. Please try again.");
      }
    },
    async resetPassword() {
      this.isMenuOpen = false;
      const user = auth.currentUser;

      if (!user || !user.email) {
        alert("Error: You must be logged in with an email account to reset your password.");
        return;
      }

      try {
        await sendPasswordResetEmail(auth, user.email);
        alert(`A password reset link has been sent to ${user.email}. Please check your spam inbox :D.`);
      } catch (error) {
        console.error("Password reset error:", error);
        alert("Failed to send reset email. Please try again.");
      }
    }
  }
}
</script>

<style scoped>

.navbar-container {
  display: flex;
  justify-content: space-between;
  align-items: center;
  background-color: #0d0d0d;
  border-bottom: 1px solid #333333;
  padding: 12px 25px;
  color: #f0f0f0;
  position: sticky;
  top: 0;
  z-index: 50;
  backdrop-filter: blur(8px);
  background-color: rgba(13, 13, 13, 0.95);
}

.navbar-left {
  display: flex;
  align-items: center;
  gap: 20px;
}

.brand-link {
  display: flex;
  align-items: center;
  text-decoration: none;
  color: inherit;
  gap: 10px;
}

.logo-img {
    height: 50px;
    width: 50px;
    object-fit: contain;
}

.brand-text {
  display: flex;
  flex-direction: column;
}

.app-name {
  font-size: 1.2em;
  font-weight: 700;
}

.tagline {
  font-size: 0.75em;
  color: #aaaaaa;
}

.status-pill {
  background-color: transparent;
  border: 1px solid #4ADE80;
  color: #4ADE80;
  padding: 4px 10px;
  border-radius: 4px;
  font-size: 0.75em;
  font-weight: 500;
  display: flex;
  align-items: center;
  gap: 4px;
  margin-left: 5px;
}

.status-icon {
    font-size: 0.9em;
}

.navbar-right {
  display: flex;
  align-items: center;
  gap: 10px;
}

.btn-ghost {
    background: none;
    border: none;
    padding: 8px 12px;
    border-radius: 6px;
    cursor: pointer;
    font-weight: 500;
    transition: background-color 0.2s, color 0.2s;
    text-decoration: none;
    display: flex;
    align-items: center;
    gap: 6px;
}

.btn-ghost:hover {
    background-color: #1e1e1e;
    color: #f0f0f0;
}

.nav-item {
  color: #f0f0f0;
  font-size: 0.95em;
}

.nav-icon-btn {
    background: none;
    border: none;
    color: #f0f0f0;
    padding: 8px 12px;
    cursor: pointer;
    font-size: 1em;
    transition: background-color 0.2s, color 0.2s;
}

.icon-img {
  width: 35px;
  height: 35px;
  object-fit: cover;
  border-radius: 50%;
}

.dropdown-user-info {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 20px 15px;
  border-bottom: 1px solid #333333;
}

.dropdown-profile-pic {
  width: 64px;
  height: 64px;
  border-radius: 50%;
  object-fit: cover;
  margin-bottom: 12px;
}

.dropdown-user-name {
  font-size: 1.1em;
  font-weight: 600;
  color: #f0f0f0;
  margin-bottom: 2px;
}

.dropdown-user-email {
  font-size: 0.9em;
  color: #aaaaaa;
  margin-bottom: 15px;
}

.welcome-section {
  text-align: center;
  margin-bottom: 5px;
}

.account-dropdown-wrapper {
  position: relative;
  display: inline-block;
}

.dropdown-menu {
  position: absolute;
  top: 100%;
  right: 0;
  z-index: 1000;
  min-width: 250px;
  background-color: #1e1e1e;
  border: 1px solid #333333;
  border-radius: 6px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.4);
  padding: 10px;
  margin-top: 10px;
  color: #f0f0f0;
}

.menu-section {
    padding-bottom: 10px;
    margin-bottom: 10px;
    border-bottom: 1px solid #333333;
}

.section-title {
    display: block;
    font-size: 0.9em;
    font-weight: 600;
    margin-bottom: 8px;
    color: #aaaaaa;
}

.privacy-options {
    display: flex;
    justify-content: space-between;
    gap: 5px;
}

.privacy-btn {
    flex-grow: 1;
    padding: 8px 5px;
    background-color: #333333;
    color: #f0f0f0;
    border: 1px solid transparent;
    border-radius: 4px;
    cursor: pointer;
    font-size: 0.8em;
    transition: all 0.2s;
}

.privacy-btn.active {
    background-color: #4A6CFD; 
    border-color: #4A6CFD;
    font-weight: 600;
}

.menu-item {
    display: block;
    width: 100%;
    text-align: left;
    padding: 8px;
    background: none;
    border: none;
    color: #f0f0f0;
    cursor: pointer;
    font-size: 1em;
    font-weight: 500;
    transition: background-color 0.2s;
}

.menu-item:hover {
    background-color: #333333;
    border-radius: 4px;
}

.sign-out-btn {
    color: #F87171;
}

.menu-actions-row.mobile-only-link {
  display: none;
}

@media (max-width: 768px) {
  .navbar-container {
    padding: 10px 15px;
    justify-content: space-between;
  }
  .navbar-container.auth-mode {
    justify-content: left;
  }

  .brand-text .tagline {
      display: none;
  }

  .logo-img {
    height: 60px;
    width: 60px;
  }

  .navbar-right .desktop-only-link {
    display: none;
  }

  .menu-item.mobile-only-link {
    display: flex;
  }
  .menu-separator.mobile-only-link {
    display: block;
  }

  .menu-actions-row.mobile-only-link {
  display: flex;
  }

  .nav-item.btn-ghost.mobile-only-link {
    flex-grow: 1;
    padding: 8px 5px;
    justify-content: center;
    background-color: #333333;
    border: 1px solid transparent;
    border-radius: 4px;
    font-size: 0.85em;
    font-weight: 500;
    transition: all 0.2s;
  }

  .menu-actions-row {
      display: flex;
      justify-content: space-between;
      gap: 8px;
      margin-bottom: 10px;
      padding: 0 10px;
      box-sizing: border-box;
  }
}

</style>