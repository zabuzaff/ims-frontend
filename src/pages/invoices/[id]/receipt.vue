<template>
  <v-container fluid class="py-4 px-4 px-md-6">
    <div class="mx-auto" style="max-width: 760px;">
      <div class="d-flex flex-column flex-md-row align-md-center justify-space-between mb-4 ga-3">
        <div>
          <div class="text-h5 font-weight-bold">Invoice Receipt</div>
          <div class="text-body-2 text-medium-emphasis">
            {{ invoice?.invoice_no }}
          </div>
        </div>
        <v-btn class="w-100 w-md-auto" variant="text" to="/invoices">Back to list</v-btn>
      </div>

      <v-alert
        v-if="errorMessage"
        type="error"
        variant="tonal"
        class="mb-4"
      >
        {{ errorMessage }}
      </v-alert>

      <v-progress-linear
        v-if="loading"
        indeterminate
        color="primary"
        class="mb-4"
      />

      <v-sheet v-if="invoice" class="pa-6 w-100" rounded="lg" border>
      <div class="d-flex justify-space-between mb-6">
        <div>
          <div class="text-subtitle-2 text-medium-emphasis">Invoice No</div>
          <div class="text-body-1">{{ invoice.invoice_no }}</div>
          <div class="text-subtitle-2 text-medium-emphasis mt-4">Bill To</div>
          <div class="text-body-1">{{ invoice.customer.name }}</div>
          <div class="text-body-2 text-medium-emphasis">
            {{ invoice.customer.email }}
          </div>
          <div class="text-body-2 text-medium-emphasis">
            {{ invoice.customer.phone }}
          </div>
          <div class="text-body-2 text-medium-emphasis">
            {{ invoice.customer.address }}
          </div>
        </div>
        <div>
          <div class="text-subtitle-2 text-medium-emphasis">Invoice Date</div>
          <div class="text-body-1">{{ formatDate(invoice.invoice_date) }}</div>
        </div>
      </div>

      <v-divider class="mb-4" />

      <div class="text-subtitle-1 font-weight-medium mb-2">Items</div>
      <v-table density="compact">
        <thead>
          <tr>
            <th class="text-left">Product</th>
            <th class="text-right">Qty</th>
            <th class="text-right">Price</th>
            <th class="text-right">Line Total</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="line in invoice.lines" :key="line.id">
            <td>{{ line.product_name }}</td>
            <td class="text-right">{{ line.quantity }}</td>
            <td class="text-right">{{ formatCurrency(line.price) }}</td>
            <td class="text-right">{{ formatCurrency(lineTotal(line)) }}</td>
          </tr>
        </tbody>
      </v-table>

      <v-divider class="my-4" />

      <div class="d-flex justify-end">
        <div class="text-right">
          <div class="text-subtitle-2 text-medium-emphasis">Total</div>
          <div class="text-h6">{{ formatCurrency(totalAmount) }}</div>
        </div>
      </div>
      </v-sheet>
    </div>
  </v-container>
</template>

<script setup lang="ts">
  import { apiRequest } from '@/services/api'

  type CustomerInfo = {
    name: string
    email: string
    phone: string
    address: string
  }

  type InvoiceLine = {
    id: number
    product_name: string
    quantity: number
    price: number
  }

  type InvoiceDetails = {
    invoice_no: string
    invoice_date: string
    customer: CustomerInfo
    lines: InvoiceLine[]
  }

  type ApiEnvelope<T> = {
    success: boolean
    message: string
    data: T
  }

  const route = useRoute()
  const invoiceId = computed(() => String(route.params.id ?? '1'))

  const invoice = ref<InvoiceDetails | null>(null)
  const loading = ref(false)
  const errorMessage = ref('')

  const loadInvoice = async () => {
    loading.value = true
    errorMessage.value = ''
    try {
      const response = await apiRequest<ApiEnvelope<any>>(`/invoice/${invoiceId.value}`)
      const data = response.data
      invoice.value = {
        invoice_no: data.invoice_no,
        invoice_date: data.invoice_date,
        customer: data.customer ?? {
          name: '',
          email: '',
          phone: '',
          address: '',
        },
        lines: (data.invoice_items ?? []).map((line: InvoiceLine) => ({
          id: line.id,
          product_name: line.product_name,
          quantity: Number(line.quantity) || 0,
          price: Number(line.price) || 0,
        })),
      }
    } catch (error: unknown) {
      errorMessage.value = (error as { message?: string })?.message || 'Failed to load invoice.'
      invoice.value = null
    } finally {
      loading.value = false
    }
  }

  watch(invoiceId, () => {
    void loadInvoice()
  }, { immediate: true })

  const lineTotal = (line: InvoiceLine) => {
    const qty = Number(line.quantity) || 0
    const price = Number(line.price) || 0
    return qty * price
  }

  const totalAmount = computed(() =>
    invoice.value?.lines.reduce((sum, line) => sum + lineTotal(line), 0) ?? 0,
  )

  const formatCurrency = (value: number) =>
    new Intl.NumberFormat('en-MY', { style: 'currency', currency: 'MYR' }).format(value || 0)

  const formatDate = (value: string) => {
    if (!value) return ''
    const [year, month, day] = value.split('-')
    if (!year || !month || !day) return value
    return `${day}-${month}-${year}`
  }
</script>
