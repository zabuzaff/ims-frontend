<template>
  <v-layout class="fill-height">
    <v-navigation-drawer
      v-model="drawer"
      app
      :permanent="mdAndUp"
      :temporary="!mdAndUp"
      :rail="mdAndUp && rail"
      width="220"
      rail-width="72"
    >
      <v-list nav>
        <v-list-item
          to="/customers"
          prepend-icon="mdi-account-multiple-outline"
          title="Customers"
        />
        <v-list-item
          to="/invoices"
          prepend-icon="mdi-file-document-outline"
          title="Invoices"
        />
      </v-list>
    </v-navigation-drawer>

    <v-app-bar app flat>
      <v-btn icon variant="text" @click="toggleDrawer">
        <v-icon :icon="drawerIcon" />
      </v-btn>
      <v-app-bar-title>Invoice Management System</v-app-bar-title>
      <v-spacer />
      <div class="text-body-2 mr-2">{{ userName || '—' }}</div>
      <v-btn icon="mdi-logout" variant="text" @click="onLogout" />
    </v-app-bar>

    <v-main>
      <router-view v-slot="{ Component }">
        <transition name="fade-slide" mode="out-in">
          <component :is="Component" />
        </transition>
      </router-view>
    </v-main>

    <v-footer app height="40">
      <div class="text-caption px-6">
        &copy; {{ currentYear }} Invoice Management System
      </div>
    </v-footer>
  </v-layout>
</template>

<script lang="ts" setup>
  import { useAuthStore } from '@/stores/auth'
  import { useDisplay } from 'vuetify'

  const auth = useAuthStore()
  const router = useRouter()
  const currentYear = new Date().getFullYear()
  const userName = computed(() => auth.user?.name ?? '')
  const { mdAndUp } = useDisplay()
  const drawer = ref(true)
  const rail = ref(false)

  const drawerIcon = computed(() => {
    if (!mdAndUp.value) return 'mdi-menu'
    return rail.value ? 'mdi-chevron-right' : 'mdi-chevron-left'
  })

  const toggleDrawer = () => {
    if (mdAndUp.value) {
      rail.value = !rail.value
      return
    }
    drawer.value = !drawer.value
  }

  watch(mdAndUp, (value) => {
    if (value) {
      drawer.value = true
    } else {
      rail.value = false
      drawer.value = false
    }
  }, { immediate: true })

  const onLogout = async () => {
    await auth.logout()
    router.replace('/login')
  }
</script>

<style>
  .fade-slide-enter-active,
  .fade-slide-leave-active {
    transition: opacity 180ms ease, transform 180ms ease;
  }

  .fade-slide-enter-from,
  .fade-slide-leave-to {
    opacity: 0;
    transform: translateY(6px);
  }
</style>
