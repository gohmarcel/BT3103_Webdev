<template>
  <div class="goals-header">
    <div class="header-icon">⚙️</div>
    <h1>Set Your Financial Goals</h1>
    <p>Review and customize your financial goals. We've pre-filled some common ones to get you started.</p>
  </div>
</template>

<script>
export default {
  name: 'GoalsHeader'
}
</script>

<style scoped>
.goals-header {
  text-align: center;
  margin-bottom: 40px;
}

.header-icon {
    font-size: 2.5rem;
    margin-bottom: 10px;
}

h1 {
  font-size: 2rem;
  font-weight: bold;
  margin-bottom: 10px;
  color: #FFFFFF;
}

p {
  font-size: 1rem;
  color: #A0A0A0;
  max-width: 600px;
  margin: 0 auto;
}
</style>