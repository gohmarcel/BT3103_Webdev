import { createRouter, createWebHistory } from 'vue-router';
import { auth, db } from '@/firebase.js';
import { doc, getDoc } from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth';

import AuthPage from '@/views/AuthPage.vue';
import ProfileSetup from '@/views/ProfileSetup.vue';
import GoalSetup from '@/views/GoalSetup.vue';
import Dashboard from '@/views/Dashboard.vue';
import UsernameSetup from '@/views/UsernameSetup.vue';

const routes = [
    { path: '/auth', name: 'Auth', component: AuthPage, meta: { requiresGuest: true } },
    { path: '/username', name: 'UsernameSetup', component: UsernameSetup, meta: { requiresAuth: true } },
    { path: '/profilesetup', name: 'ProfileSetup', component: ProfileSetup, meta: { requiresAuth: true } },
    { path: '/goalsetup', name: 'GoalSetup', component: GoalSetup, meta: { requiresAuth: true } },
    { path: '/dashboard', name: 'Dashboard', component: Dashboard, meta: { requiresAuth: true, requiresSetupComplete: true } },
    { path: '/', redirect: '/auth' },
    { path: '/:pathMatch(.*)*', redirect: '/' }
];

const router = createRouter({ history: createWebHistory(), routes });

const getCurrentUser = () => {
return new Promise((resolve, reject) => {
    const unsubscribe = onAuthStateChanged(auth, user => {
    unsubscribe();
    resolve(user);
    }, reject);
});
};

const getUserStatus = async (u) => {
    if (!u) return { isAuthenticated: false };

    try {
        let needsUsername = true;
        
        if (u.displayName) {
            const usernameRef = doc(db, "usernames", u.displayName.toLowerCase());
            const usernameSnap = await getDoc(usernameRef);
            
            if (usernameSnap.exists() && usernameSnap.data().uid === u.uid) {
                needsUsername = false;
            }
        }
        
        if (needsUsername) {
            return { isAuthenticated: true, needsUsername: true, isSetupComplete: false };
        }

        const userProfileRef = doc(db, 'users', u.uid);
        const userProfileSnap = await getDoc(userProfileRef);
        
        const isSetupComplete = userProfileSnap.exists() && userProfileSnap.data().isSetupComplete;
        
        return { 
            isAuthenticated: true,
            needsUsername: false,
            isSetupComplete: isSetupComplete
        };

    } catch (e) {
        console.error("Error fetching user profile during routing:", e);
        return { isAuthenticated: true, needsUsername: true, isSetupComplete: false };
    }
};

router.beforeEach(async (to, from, next) => {
    
    const requiresAuth = to.matched.some(record => record.meta.requiresAuth);
    const requiresGuest = to.matched.some(record => record.meta.requiresGuest);
    const requiresSetupComplete = to.matched.some(record => record.meta.requiresSetupComplete);
    const user = await getCurrentUser();
    const status = user ? await getUserStatus(user) : { isAuthenticated: false }

    if (requiresAuth && !status.isAuthenticated) {
        return next({ name: 'Auth' });
    } 
    
    if (status.isAuthenticated) {
        if (requiresGuest) {
            if (status.needsUsername) {
                return next({ name: 'UsernameSetup' });
            }
            if (status.isSetupComplete) {
                return next({ name: 'Dashboard' });
            }
            return next({ name: 'ProfileSetup' });
        }
        
        if (status.needsUsername && to.name !== 'UsernameSetup') {
            return next({ name: 'UsernameSetup' });
        }
        
        if (!status.needsUsername && !status.isSetupComplete) {
            
            if (to.name === 'ProfileSetup' || to.name === 'GoalSetup' || to.name === 'UsernameSetup') {
                return next();
            }
            return next({ name: 'ProfileSetup' });
        }
    }
    next();
});

export default router;