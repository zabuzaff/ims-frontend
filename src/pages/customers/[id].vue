<template>
  <v-container fluid class="py-4 px-4 px-md-6">
    <div class="d-flex flex-column flex-md-row align-md-center justify-space-between mb-4 ga-3">
      <div>
        <div class="text-h5 font-weight-bold">
          {{ isEdit ? 'Edit Customer' : 'New Customer' }}
        </div>
        <div class="text-body-2 text-medium-emphasis">
          {{ isEdit ? 'Update customer details.' : 'Create a new customer record.' }}
        </div>
      </div>
      <v-btn class="w-100 w-md-auto" variant="text" to="/customers">Back to list</v-btn>
    </div>

    <v-card class="pa-6 w-100">
      <v-form ref="formRef" @submit.prevent="onSubmit">
        <v-text-field
          v-model="form.name"
          :rules="nameRules"
          label="Name"
          required
          variant="outlined"
        />
        <v-text-field
          v-model="form.email"
          label="Email"
          type="email"
          variant="outlined"
        />
        <v-text-field
          v-model="form.phone"
          label="Phone"
          variant="outlined"
        />
        <v-textarea
          v-model="form.address"
          label="Address"
          rows="3"
          variant="outlined"
        />

        <div class="d-flex justify-end">
          <v-btn color="primary" type="submit">
            {{ isEdit ? 'Update Customer' : 'Create Customer' }}
          </v-btn>
        </div>
      </v-form>
    </v-card>

    <v-dialog v-model="dialogOpen" max-width="420">
      <v-card>
        <v-card-title class="text-h6">
          {{ dialogTitle }}
        </v-card-title>
        <v-card-text>
          {{ dialogMessage }}
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn color="primary" @click="dialogOpen = false">OK</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </v-container>
</template>

<script setup lang="ts">
  import { apiRequest } from '@/services/api'

  type Customer = {
    id?: number
    name: string
    email: string
    phone: string
    address: string
  }

  type ApiEnvelope<T> = {
    success: boolean
    message: string
    data: T
  }

  const route = useRoute()
  const router = useRouter()

  const formRef = ref()
  const dialogOpen = ref(false)
  const dialogTitle = ref('Success')
  const dialogMessage = ref('')
  const loading = ref(false)

  const customerId = computed(() => String(route.params.id ?? 'new'))
  const isEdit = computed(() => customerId.value !== 'new')

  const emptyForm: Customer = {
    name: '',
    email: '',
    phone: '',
    address: '',
  }

  const form = reactive({ ...emptyForm })

  const loadCustomer = async () => {
    if (!isEdit.value) {
      Object.assign(form, { ...emptyForm })
      return
    }

    loading.value = true
    try {
      const response = await apiRequest<ApiEnvelope<Customer>>(`/customer/${customerId.value}`)
      Object.assign(form, response.data ?? emptyForm)
    } catch (error: unknown) {
      dialogTitle.value = 'Error'
      dialogMessage.value = (error as { message?: string })?.message || 'Failed to load customer.'
      dialogOpen.value = true
    } finally {
      loading.value = false
    }
  }

  watch(customerId, () => {
    void loadCustomer()
  }, { immediate: true })

  const nameRules = [(value: string) => !!value || 'Name is required']

  const onSubmit = async () => {
    const result = await formRef.value?.validate?.()
    if (result?.valid === false) return
    loading.value = true

    try {
      const payload = {
        name: form.name,
        email: form.email,
        phone: form.phone,
        address: form.address,
      }
      const response = isEdit.value
        ? await apiRequest<ApiEnvelope<Customer>>(`/customer/${customerId.value}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        })
        : await apiRequest<ApiEnvelope<Customer>>('/customer', {
          method: 'POST',
          body: JSON.stringify(payload),
        })

      dialogTitle.value = 'Success'
      dialogMessage.value = response.message || (isEdit.value
        ? 'Customer updated successfully.'
        : 'Customer created successfully.')
      await router.push('/customers')
    } catch (error: unknown) {
      dialogTitle.value = 'Error'
      dialogMessage.value = (error as { message?: string })?.message || 'Failed to save customer.'
      dialogOpen.value = true
    } finally {
      loading.value = false
    }
  }
</script>
