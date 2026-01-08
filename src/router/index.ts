/**
 * router/index.ts
 *
 * Automatic routes for `./src/pages/*.vue`
 */

// Composables
import { createRouter, createWebHistory } from 'vue-router'
import type { RouteRecordRaw } from 'vue-router'
import { setupLayouts } from 'virtual:generated-layouts'
import { routes } from 'vue-router/auto-routes'
import pinia from '@/stores'
import { useAuthStore } from '@/stores/auth'

const applyAuthLayout = (route: RouteRecordRaw): RouteRecordRaw => {
  const children = route.children?.map(applyAuthLayout)

  if (route.path === '/login') {
    return {
      ...route,
      meta: { ...(route.meta ?? {}), layout: 'auth' },
      children,
    }
  }

  return { ...route, children }
}

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: setupLayouts(routes.map(applyAuthLayout)),
})

router.beforeEach(async (to) => {
  const auth = useAuthStore(pinia)

  if (to.path === '/login') {
    await auth.ensureUser()
    if (auth.user) return { path: '/' }
    return true
  }

  await auth.ensureUser()
  if (!auth.user && !auth.token) {
    return { path: '/login', query: { redirect: to.fullPath } }
  }

  return true
})

// Workaround for https://github.com/vitejs/vite/issues/11804
router.onError((err, to) => {
  if (err?.message?.includes?.('Failed to fetch dynamically imported module')) {
    if (localStorage.getItem('vuetify:dynamic-reload')) {
      console.error('Dynamic import error, reloading page did not fix it', err)
    } else {
      console.log('Reloading page to fix dynamic import error')
      localStorage.setItem('vuetify:dynamic-reload', 'true')
      location.assign(to.fullPath)
    }
  } else {
    console.error(err)
  }
})

router.isReady().then(() => {
  localStorage.removeItem('vuetify:dynamic-reload')
})

export default router
