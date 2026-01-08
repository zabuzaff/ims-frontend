<template>
  <v-container class="py-4 px-4 px-md-6" fluid>
    <div class="d-flex flex-column flex-md-row align-md-center justify-space-between mb-4 ga-3">
      <div>
        <div class="text-h5 font-weight-bold">Invoices</div>
        <div class="text-body-2 text-medium-emphasis">
          Manage your invoices.
        </div>
      </div>

      <v-btn class="w-100 w-md-auto" color="primary" prepend-icon="mdi-plus" to="/invoices/new">
        New Invoice
      </v-btn>
    </div>

    <v-alert
      v-if="errorMessage"
      class="mb-4"
      type="error"
      variant="tonal"
    >
      {{ errorMessage }}
    </v-alert>

    <v-card>
      <v-data-table-server
        :headers="headers"
        item-value="id"
        :items="items"
        :items-length="totalItems"
        :loading="loading"
        density="compact"
        :mobile-breakpoint="600"
        @update:options="loadItems"
      >
        <template #item.invoice_date="{ item }">
          {{ formatDate(item.invoice_date) }}
        </template>
        <template #item.actions="{ item }">
          <div class="d-flex justify-center">
            <v-btn
              icon="mdi-pencil"
              color="primary"
              :to="`/invoices/${item.id}`"
              variant="text"
            />
            <v-btn
              icon="mdi-receipt-text-outline"
              color="secondary"
              :to="`/invoices/${item.id}/receipt`"
              variant="text"
            />
            <v-btn
              icon="mdi-delete"
              color="error"
              variant="text"
              @click="promptDelete(item)"
            />
          </div>
        </template>
      </v-data-table-server>
    </v-card>

    <v-dialog v-model="deleteDialogOpen" max-width="420">
      <v-card>
        <v-card-title class="text-h6">Delete Invoice</v-card-title>
        <v-card-text>
          Are you sure you want to delete invoice {{ selectedInvoice?.invoice_no }}?
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn variant="text" @click="deleteDialogOpen = false">Cancel</v-btn>
          <v-btn color="error" @click="confirmDelete">Delete</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </v-container>
</template>

<script setup lang="ts">
  import { apiRequest } from '@/services/api'

  type InvoiceRow = {
    id: number
    invoice_no: string
    invoice_date: string
    total_amount: number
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
    { title: 'Invoice No', key: 'invoice_no' },
    { title: 'Invoice Date', key: 'invoice_date' },
    { title: 'Total Amount', key: 'total_amount' },
    { title: 'Actions', key: 'actions', sortable: false, align: 'center' },
  ]

  const items = ref<InvoiceRow[]>([])
  const totalItems = ref(0)
  const loading = ref(false)
  const errorMessage = ref('')
  const deleteDialogOpen = ref(false)
  const selectedInvoice = ref<InvoiceRow | null>(null)
  const lastOptions = ref<{ page?: number; itemsPerPage?: number }>({})

  function formatDate (value: string) {
    if (!value) return ''
    const [year, month, day] = value.split('-')
    if (!year || !month || !day) return value
    return `${day}-${month}-${year}`
  }

  async function loadItems (options?: { page?: number; itemsPerPage?: number }) {
    loading.value = true
    errorMessage.value = ''
    try {
      const page = options?.page ?? lastOptions.value.page ?? 1
      const itemsPerPage = options?.itemsPerPage ?? lastOptions.value.itemsPerPage ?? 10
      lastOptions.value = { page, itemsPerPage }

      const response = await apiRequest<ApiEnvelope<PaginatedResponse<InvoiceRow>>>(`/invoice?page=${page}&per_page=${itemsPerPage}`)
      items.value = response.data?.items ?? []
      totalItems.value = response.data?.total ?? 0
    } catch (error: unknown) {
      errorMessage.value = (error as { message?: string })?.message || 'Failed to load invoices.'
      items.value = []
      totalItems.value = 0
    }
    loading.value = false
  }

  function promptDelete (invoice: InvoiceRow) {
    selectedInvoice.value = invoice
    deleteDialogOpen.value = true
  }

  async function confirmDelete () {
    if (!selectedInvoice.value) return
    loading.value = true
    errorMessage.value = ''
    try {
      await apiRequest<ApiEnvelope<unknown>>(`/invoice/${selectedInvoice.value.id}`, {
        method: 'DELETE',
      })
      deleteDialogOpen.value = false
      selectedInvoice.value = null
      await loadItems()
    } catch (error: unknown) {
      errorMessage.value = (error as { message?: string })?.message || 'Failed to delete invoice.'
    } finally {
      loading.value = false
    }
  }
</script>
