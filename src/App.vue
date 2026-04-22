<template>
  <NavBar/>
  <router-view/>
  <Toaster position="top-center" richColors />
</template>

<script>
import NavBar from './components/NavBar/NavBar.vue'
import { Toaster, toast } from 'vue-sonner'
import 'vue-sonner/style.css'

export default {
  name: 'App',
  components: {
    NavBar,
    Toaster
  },
  setup() {
    return {
      toast
    }
  }
}
</script>

<style>

html, body {
  margin: 0;
  padding: 0;
  background-color: #121212;
  height: 100%;
  width: 100%;
}

body {
  font-family: Avenir, Helvetica, Arial, sans-serif;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}

a {
  text-decoration: none;
  color: inherit;
}
</style>

<style scoped>
#app {
  min-height: 100vh;
  background-color: #121212; 
}
</style>