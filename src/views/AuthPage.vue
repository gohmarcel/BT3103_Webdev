<template>
  <div class="auth-container">
    <AuthHeader />
    <AuthForm />
    <AuthFooter />
  </div>
</template>

<script>
import AuthHeader from '@/components/Auth/AuthHeader.vue'
import AuthForm from '@/components/Auth/AuthForm.vue'
import AuthFooter from '@/components/Auth/AuthFooter.vue'

export default {
  name: 'AuthPage',
  components: {
    AuthHeader,
    AuthForm,
    AuthFooter
  }
}
</script>

<style scoped>
.auth-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 100vh;
  background-color: #121212;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
  padding: 20px;
}
</style>