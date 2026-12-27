import { createApp } from 'vue'
import App from './App.vue'
import { startNet } from './net'
import './style.css'

startNet()
createApp(App).mount('#app')
