<template>
  <v-container class="fill-height d-flex align-center justify-center">
    <v-card class="pa-6" max-width="420" width="100%" rounded="lg" variant="tonal">
      <div class="text-h5 font-weight-bold mb-1">Sign in</div>
      <div class="text-body-2 text-medium-emphasis mb-2">
        Invoice Management System
      </div>
      <div class="text-body-2 text-medium-emphasis mb-6">
        Use your account credentials to continue.
      </div>

      <v-form @submit.prevent="onSubmit">
        <v-alert
          v-if="auth.errorMessage"
          class="mb-4"
          density="compact"
          type="error"
          variant="tonal"
        >
          {{ auth.errorMessage }}
        </v-alert>

        <v-text-field
          v-model="email"
          autocomplete="email"
          label="Email"
          type="email"
          variant="outlined"
        />

        <v-text-field
          v-model="password"
          autocomplete="current-password"
          label="Password"
          type="password"
          variant="outlined"
        />

        <v-checkbox
          v-model="remember"
          class="mt-n2"
          label="Remember me"
        />

        <v-btn class="mt-2" color="primary" :loading="auth.loading" block type="submit">
          Sign in
        </v-btn>
      </v-form>
    </v-card>
  </v-container>
</template>

<script setup lang="ts">
  import { useAuthStore } from '@/stores/auth'

  const router = useRouter()
  const route = useRoute()
  const auth = useAuthStore()
  const email = ref('')
  const password = ref('')
  const remember = ref(false)

  const onSubmit = async () => {
    const user = await auth.login({
      email: email.value,
      password: password.value,
      remember: remember.value,
    })
    if (!user) return
    const redirect = typeof route.query.redirect === 'string' ? route.query.redirect : '/'
    await router.replace(redirect)
  }
</script>
