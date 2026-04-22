<template>
    <footer class="auth-footer">
      <p>By continuing, you agree to our Terms of Service and Privacy Policy</p>
    </footer>
  </template>
  
  <script>
  export default {
    name: 'AuthFooter'
  }
  </script>
  
  <style scoped>
  .auth-footer {
    margin-top: 40px;
    text-align: center;
  }
  
  p {
    font-size: 0.8rem;
    color: #777;
    max-width: 300px;
  }
  </style>