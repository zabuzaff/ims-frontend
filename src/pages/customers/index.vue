<template>
  <v-container fluid class="py-4 px-4 px-md-6">
    <div class="d-flex flex-column flex-md-row align-md-center justify-space-between mb-4 ga-3">
      <div>
        <div class="text-h5 font-weight-bold">Customers</div>
        <div class="text-body-2 text-medium-emphasis">
          Manage your customer records.
        </div>
      </div>

      <v-btn class="w-100 w-md-auto" color="primary" prepend-icon="mdi-plus" to="/customers/new">
        New Customer
      </v-btn>
    </div>

    <v-alert
      v-if="errorMessage"
      type="error"
      variant="tonal"
      class="mb-4"
    >
      {{ errorMessage }}
    </v-alert>

    <v-card class="w-100">
      <v-data-table-server
        :headers="headers"
        :items="items"
        :items-length="totalItems"
        :loading="loading"
        density="compact"
        :mobile-breakpoint="600"
        item-value="id"
        @update:options="loadItems"
      >
        <template #item.actions="{ item }">
          <div class="d-flex justify-center">
            <v-btn
              icon="mdi-pencil"
              color="primary"
              :to="`/customers/${item.id}`"
              variant="text"
            />
          </div>
        </template>
      </v-data-table-server>
    </v-card>
  </v-container>
</template>

<script setup lang="ts">
  import { apiRequest } from '@/services/api'

  type Customer = {
    id: number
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

  type PaginatedResponse<T> = {
    items: T[]
    total: number
  }

  const headers = [
    { title: 'Name', key: 'name' },
    { title: 'Email', key: 'email' },
    { title: 'Phone', key: 'phone' },
    { title: 'Address', key: 'address' },
    { title: 'Actions', key: 'actions', sortable: false, align: 'center' },
  ]

  const items = ref<Customer[]>([])
  const totalItems = ref(0)
  const loading = ref(false)
  const errorMessage = ref('')

  const lastOptions = ref<{ page?: number; itemsPerPage?: number }>({})

  const loadItems = async (options?: { page?: number; itemsPerPage?: number }) => {
    loading.value = true
    errorMessage.value = ''
    try {
      const page = options?.page ?? lastOptions.value.page ?? 1
      const itemsPerPage = options?.itemsPerPage ?? lastOptions.value.itemsPerPage ?? 10
      lastOptions.value = { page, itemsPerPage }

      const response = await apiRequest<ApiEnvelope<PaginatedResponse<Customer>>>(`/customer?page=${page}&per_page=${itemsPerPage}`)
      items.value = response.data?.items ?? []
      totalItems.value = response.data?.total ?? 0
    } catch (error: unknown) {
      errorMessage.value = (error as { message?: string })?.message || 'Failed to load customers.'
      items.value = []
      totalItems.value = 0
    }
    loading.value = false
  }
</script>
