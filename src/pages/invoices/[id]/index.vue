<template>
  <v-container fluid class="py-4 px-4 px-md-6">
    <div class="d-flex flex-column flex-md-row align-md-center justify-space-between mb-4 ga-3">
      <div>
        <div class="text-h5 font-weight-bold">
          {{ isEdit ? 'Edit Invoice' : 'New Invoice' }}
        </div>
        <div class="text-body-2 text-medium-emphasis">
          {{ isEdit ? 'Update invoice details.' : 'Create a new invoice.' }}
        </div>
      </div>
      <v-btn class="w-100 w-md-auto" variant="text" to="/invoices">Back to list</v-btn>
    </div>

    <v-card class="pa-6 w-100">
      <v-form ref="formRef" @submit.prevent="onSubmit">
        <v-row>
          <v-col cols="12" md="3">
            <v-select
              v-model="form.customer_id"
              :items="customers"
              item-title="name"
              item-value="id"
              :rules="customerRules"
              label="Customer"
              required
              variant="outlined"
            />
          </v-col>
          <v-col cols="12" md="3">
            <v-text-field
              v-model="form.invoice_no"
              :rules="invoiceNoRules"
              label="Invoice No"
              required
              variant="outlined"
            />
          </v-col>
          <v-col cols="12" md="3">
            <v-menu
              v-model="dateMenu"
              :close-on-content-click="false"
              transition="scale-transition"
            >
              <template #activator="{ props }">
                <v-text-field
                  v-bind="props"
                  :model-value="formatDisplayDate(form.invoice_date)"
                  label="Invoice Date"
                  placeholder="dd-mm-yyyy"
                  readonly
                  variant="outlined"
                />
              </template>
              <v-date-picker
                :model-value="form.invoice_date"
                @update:model-value="onDateSelected"
              />
            </v-menu>
          </v-col>
          <v-col cols="12" md="3">
            <v-text-field
              :model-value="formatCurrency(totalAmount)"
              label="Total Amount"
              readonly
              variant="outlined"
            />
          </v-col>
        </v-row>

        <div class="d-flex align-center justify-space-between mb-2 mt-4">
          <div class="text-subtitle-1 font-weight-medium">Line Items</div>
          <v-btn
            color="secondary"
            prepend-icon="mdi-plus"
            variant="tonal"
            @click="addLine"
          >
            Add Line
          </v-btn>
        </div>

        <v-row
          v-for="(line, index) in form.lines"
          :key="line.id"
          class="mb-2"
        >
          <v-col cols="12" md="5">
            <v-text-field
              v-model="line.product_name"
              label="Product Name"
              variant="outlined"
            />
          </v-col>
          <v-col cols="12" md="2">
            <v-text-field
              v-model.number="line.quantity"
              label="Quantity"
              type="number"
              min="0"
              variant="outlined"
            />
          </v-col>
          <v-col cols="12" md="2">
            <v-text-field
              v-model.number="line.price"
              label="Price"
              type="number"
              min="0"
              step="0.01"
              variant="outlined"
            />
          </v-col>
          <v-col cols="12" md="2">
            <v-text-field
              :model-value="formatCurrency(lineTotal(line))"
              label="Line Total"
              readonly
              variant="outlined"
            />
          </v-col>
          <v-col cols="12" md="1" class="d-flex align-center justify-end">
            <v-btn
              icon="mdi-delete"
              variant="text"
              @click="removeLine(index)"
            />
          </v-col>
        </v-row>

        <div class="d-flex justify-end mt-4">
          <v-btn color="primary" type="submit">
            {{ isEdit ? 'Update Invoice' : 'Create Invoice' }}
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
    id: number
    name: string
    email?: string
    phone?: string
    address?: string
  }

  type InvoiceLine = {
    id: number
    product_name: string
    quantity: number
    price: number
  }

  type InvoiceResponse = {
    id: number
    customer_id: number
    invoice_no: string
    invoice_date: string
    total_amount: number
    invoice_items?: InvoiceLine[]
    customer?: Customer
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
  const customers = ref<Customer[]>([])
  const dateMenu = ref(false)

  const invoiceId = computed(() => String(route.params.id ?? 'new'))
  const isEdit = computed(() => invoiceId.value !== 'new')

  const emptyLine = (): InvoiceLine => ({
    id: Math.floor(Math.random() * 1_000_000),
    product_name: '',
    quantity: 1,
    price: 0,
  })

  const emptyForm = {
    customer_id: null as number | null,
    invoice_no: '',
    invoice_date: '',
    total_amount: 0,
    lines: [emptyLine()],
  }

  const invoiceNoRules = [(value: string) => !!value || 'Invoice No is required']
  const customerRules = [(value: number | null) => !!value || 'Customer is required']

  const lineTotal = (line: InvoiceLine) => {
    const qty = Number(line.quantity) || 0
    const price = Number(line.price) || 0
    return qty * price
  }

  const totalAmount = computed(() => form.lines.reduce((sum, line) => sum + lineTotal(line), 0))

  const formatCurrency = (value: number) =>
    new Intl.NumberFormat('en-MY', { style: 'currency', currency: 'MYR' }).format(value || 0)

  const toIsoDate = (value: string | Date | null | undefined) => {
    if (!value) return ''
    if (value instanceof Date) {
      const year = value.getFullYear()
      const month = String(value.getMonth() + 1).padStart(2, '0')
      const day = String(value.getDate()).padStart(2, '0')
      return `${year}-${month}-${day}`
    }
    if (value.includes('T')) {
      return value.slice(0, 10)
    }
    const parts = value.split('-')
    if (parts.length === 3 && parts[0].length === 2 && parts[2].length === 4) {
      return `${parts[2]}-${parts[1]}-${parts[0]}`
    }
    return value
  }

  const formatDisplayDate = (value: string) => {
    if (!value) return ''
    const parts = value.split('-')
    if (parts.length === 3 && parts[0].length === 4) {
      return `${parts[2]}-${parts[1]}-${parts[0]}`
    }
    return value
  }

  const form = reactive({ ...emptyForm })

  const loadCustomers = async () => {
    try {
      const response = await apiRequest<ApiEnvelope<Customer[]>>('/customer')
      customers.value = response.data ?? []
      if (!form.customer_id && customers.value.length > 0) {
        form.customer_id = customers.value[0].id
      }
    } catch (error: unknown) {
      dialogTitle.value = 'Error'
      dialogMessage.value = (error as { message?: string })?.message || 'Failed to load customers.'
      dialogOpen.value = true
    }
  }

  const loadInvoice = async () => {
    if (!isEdit.value) {
      Object.assign(form, { ...emptyForm, lines: [emptyLine()] })
      return
    }

    loading.value = true
    try {
      const response = await apiRequest<ApiEnvelope<InvoiceResponse>>(`/invoice/${invoiceId.value}`)
      const invoice = response.data
      const lines = (invoice?.invoice_items ?? []).map(line => ({
        id: line.id,
        product_name: line.product_name,
        quantity: Number(line.quantity) || 0,
        price: Number(line.price) || 0,
      }))
      Object.assign(form, {
        customer_id: invoice?.customer_id ?? invoice?.customer?.id ?? null,
        invoice_no: invoice?.invoice_no ?? '',
        invoice_date: invoice?.invoice_date ?? '',
        total_amount: invoice?.total_amount ?? 0,
        lines: lines.length ? lines : [emptyLine()],
      })
    } catch (error: unknown) {
      dialogTitle.value = 'Error'
      dialogMessage.value = (error as { message?: string })?.message || 'Failed to load invoice.'
      dialogOpen.value = true
    } finally {
      loading.value = false
    }
  }

  watch(invoiceId, () => {
    void loadInvoice()
  }, { immediate: true })

  void loadCustomers()

  const addLine = () => {
    form.lines.push(emptyLine())
  }

  const removeLine = (index: number) => {
    if (form.lines.length <= 1) return
    form.lines.splice(index, 1)
  }

  const onDateSelected = (value: string | Date | null) => {
    form.invoice_date = toIsoDate(value)
    dateMenu.value = false
  }

  const onSubmit = async () => {
    const result = await formRef.value?.validate?.()
    if (result?.valid === false) return

    loading.value = true
    try {
      const lines = form.lines
        .filter(line => line.product_name || line.quantity || line.price)
        .map(line => ({
          product_name: line.product_name,
          quantity: Number(line.quantity) || 0,
          price: Number(line.price) || 0,
        }))

      const payload = {
        customer_id: form.customer_id,
        invoice_no: form.invoice_no,
        invoice_date: toIsoDate(form.invoice_date),
        total_amount: totalAmount.value,
        lines,
      }

      const response = isEdit.value
        ? await apiRequest<ApiEnvelope<InvoiceResponse>>(`/invoice/${invoiceId.value}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        })
        : await apiRequest<ApiEnvelope<InvoiceResponse>>('/invoice', {
          method: 'POST',
          body: JSON.stringify(payload),
        })

      dialogTitle.value = 'Success'
      dialogMessage.value = response.message || (isEdit.value
        ? 'Invoice updated successfully.'
        : 'Invoice created successfully.')
      await router.push('/invoices')
    } catch (error: unknown) {
      dialogTitle.value = 'Error'
      dialogMessage.value = (error as { message?: string })?.message || 'Failed to save invoice.'
      dialogOpen.value = true
    } finally {
      loading.value = false
    }
  }
</script>
