import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { useOutletContext } from 'react-router-dom'
import {
  addAdminProductCrates,
  createAdminProduct,
  fetchAvailableCrateCount,
  updateAdminProduct,
  updateAdminProductAvailability,
} from '../../lib/admin.js'
import { useAuth } from '../../auth/useAuth.js'

function Card({ children, className = '' }) {
  return (
    <section className={`rounded-xl border border-line bg-white ${className}`}>
      {children}
    </section>
  )
}

function formatPeso(value) {
  return `₱${Number(value).toLocaleString('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

function GradeBadge({ grade, index }) {
  const styles = [
    'bg-gold-soft text-turn',
    'bg-leaf-soft text-leaf-deep',
    'bg-slate-100 text-mute',
  ]

  return (
    <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${styles[index % styles.length]}`}>
      {grade}
    </span>
  )
}

function ProductForm({ product, grades, onCancel, onSave, saving, error }) {
  const [values, setValues] = useState({
    name: product?.name || '',
    description: product?.description || '',
    pricePerKilogram: product?.pricePerKilogram ?? '',
    gradeId: product?.gradeId ?? grades[0]?.id ?? '',
    minimumOrderQuantity: product?.minimumOrderQuantity ?? 1,
  })
  const [initialCrateWeights, setInitialCrateWeights] = useState([])
  const inputClass = 'mt-1 w-full rounded-lg border border-line bg-white px-3 py-2 text-sm focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/40'

  function updateField(event) {
    setValues((current) => ({ ...current, [event.target.name]: event.target.value }))
  }

  function submit(event) {
    event.preventDefault()
    onSave({
      name: values.name.trim(),
      description: values.description.trim(),
      pricePerKilogram: Number(values.pricePerKilogram),
      unit: 'kg',
      gradeId: Number(values.gradeId),
      minimumOrderQuantity: Number(values.minimumOrderQuantity),
      ...(!product && {
        initialCrateWeightsKg: initialCrateWeights.map(Number),
      }),
    })
  }

  return (
    <Card className="p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="font-display text-lg font-bold">
          {product ? 'Edit product' : 'Add product'}
        </h2>
        <button type="button" onClick={onCancel} className="text-sm font-semibold text-mute hover:text-ink">
          Close
        </button>
      </div>
      {!grades.length ? (
        <p className="rounded-lg bg-gold-soft/60 p-3 text-sm text-ink">
          No active product grades are available from the backend. A product cannot be saved until a grade exists.
        </p>
      ) : (
        <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
          <label className="text-sm font-medium">
            Product name
            <input name="name" value={values.name} onChange={updateField} required maxLength={150} className={inputClass} />
          </label>
          <label className="text-sm font-medium">
            Product grade
            <select name="gradeId" value={values.gradeId} onChange={updateField} required className={inputClass}>
              {grades.map((grade) => (
                <option key={grade.id} value={grade.id}>{grade.name}</option>
              ))}
            </select>
          </label>
          <label className="text-sm font-medium">
            Price per kilogram (₱)
            <input
              name="pricePerKilogram"
              type="number"
              min="0.01"
              step="0.01"
              value={values.pricePerKilogram}
              onChange={updateField}
              required
              className={inputClass}
            />
          </label>
          <label className="text-sm font-medium">
            Minimum order (crates)
            <input
              name="minimumOrderQuantity"
              type="number"
              min="1"
              step="1"
              value={values.minimumOrderQuantity}
              onChange={updateField}
              required
              className={inputClass}
            />
          </label>
          <label className="text-sm font-medium sm:col-span-2">
            Description and quality details
            <textarea name="description" value={values.description} onChange={updateField} rows="2" className={inputClass} />
          </label>
          {!product && (
            <section className="space-y-3 rounded-lg border border-line bg-surface p-4 sm:col-span-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold">Initial Stock / Add Crates</h3>
                  <p className="mt-1 text-xs text-mute">Add actual weight for each crate. You can also create this product without initial stock.</p>
                </div>
                <button
                  type="button"
                  onClick={() => setInitialCrateWeights((current) => [...current, ''])}
                  className="rounded-lg border border-line bg-white px-3 py-2 text-sm font-semibold text-ink hover:bg-surface"
                >
                  Add Crate
                </button>
              </div>
              {initialCrateWeights.map((weight, index) => (
                <div key={index} className="flex flex-wrap items-end gap-2">
                  <label className="min-w-[180px] flex-1 text-sm font-medium">
                    Crate {index + 1} actual weight (kg)
                    <input
                      type="number"
                      min="0.01"
                      max="999999.99"
                      step="0.01"
                      required
                      value={weight}
                      onChange={(event) => setInitialCrateWeights((current) => current.map(
                        (item, itemIndex) => itemIndex === index ? event.target.value : item,
                      ))}
                      className={inputClass}
                    />
                  </label>
                  <button
                    type="button"
                    aria-label={`Remove crate ${index + 1}`}
                    onClick={() => setInitialCrateWeights((current) => current.filter(
                      (_, itemIndex) => itemIndex !== index,
                    ))}
                    className="rounded-lg border border-line bg-white px-3 py-2 text-sm font-semibold text-mute hover:text-ink"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </section>
          )}
          {error && <p role="alert" className="text-sm text-red-700 sm:col-span-2">{error}</p>}
          <div className="flex gap-2 sm:col-span-2">
            <button type="submit" disabled={saving} className="rounded-lg bg-gold px-4 py-2 text-sm font-semibold text-ink hover:bg-gold-deep disabled:cursor-not-allowed disabled:opacity-60">
              {saving ? 'Saving...' : product ? 'Save changes' : 'Add product'}
            </button>
            <button type="button" onClick={onCancel} className="rounded-lg border border-line bg-white px-4 py-2 text-sm font-semibold text-ink hover:bg-surface">
              Cancel
            </button>
          </div>
        </form>
      )}
    </Card>
  )
}

function StockForm({ product, saving, error, onCancel, onSubmit }) {
  const [weights, setWeights] = useState([''])
  const inputClass = 'mt-1 w-full rounded-lg border border-line bg-white px-3 py-2 text-sm focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/40'

  function submit(event) {
    event.preventDefault()
    onSubmit(weights.map(Number))
  }

  return (
    <motion.section
        role="dialog"
        aria-modal="true"
        aria-labelledby="stock-dialog-title"
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl border border-line bg-white p-5 shadow-xl"
        initial={{ y: 8, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 8, opacity: 0 }}
        transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h2 id="stock-dialog-title" className="font-display text-lg font-bold">Manage Stock</h2>
            <p className="mt-1 text-sm text-mute">Product: <span className="font-semibold text-ink">{product.name}</span></p>
          </div>
          <button type="button" onClick={onCancel} disabled={saving} className="text-sm font-semibold text-mute hover:text-ink disabled:opacity-60">
            Close
          </button>
        </div>
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-3">
            <h3 className="text-sm font-semibold">New Crates</h3>
            {weights.map((weight, index) => (
              <div key={index} className="flex flex-wrap items-end gap-2">
                <label className="min-w-[180px] flex-1 text-sm font-medium">
                  Crate {index + 1} actual weight (kg)
                  <input
                    type="number"
                    min="0.01"
                    max="999999.99"
                    step="0.01"
                    required
                    value={weight}
                    onChange={(event) => setWeights((current) => current.map(
                      (item, itemIndex) => itemIndex === index ? event.target.value : item,
                    ))}
                    className={inputClass}
                  />
                </label>
                <button
                  type="button"
                  aria-label={`Remove crate ${index + 1}`}
                  onClick={() => setWeights((current) => current.filter(
                    (_, itemIndex) => itemIndex !== index,
                  ))}
                  className="rounded-lg border border-line bg-white px-3 py-2 text-sm font-semibold text-mute hover:text-ink"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setWeights((current) => [...current, ''])}
            className="rounded-lg border border-line bg-white px-3 py-2 text-sm font-semibold text-ink hover:bg-surface"
          >
            Add Crate
          </button>
          {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
          <div className="flex flex-wrap gap-2">
            <button type="submit" disabled={saving || !weights.length} className="rounded-lg bg-gold px-4 py-2 text-sm font-semibold text-ink hover:bg-gold-deep disabled:cursor-not-allowed disabled:opacity-60">
              {saving ? 'Adding stock...' : 'Add Stock'}
            </button>
            <button type="button" onClick={onCancel} disabled={saving} className="rounded-lg border border-line bg-white px-4 py-2 text-sm font-semibold text-ink hover:bg-surface disabled:opacity-60">
              Cancel
            </button>
          </div>
        </form>
    </motion.section>
  )
}

export default function ManageProducts() {
  const { token } = useAuth()
  const { products, setProducts, grades, loading, error, retry } = useOutletContext()
  const [editingProduct, setEditingProduct] = useState(null)
  const [formOpen, setFormOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')
  const [actionError, setActionError] = useState('')
  const [actionSuccess, setActionSuccess] = useState('')
  const [availabilityProductId, setAvailabilityProductId] = useState(null)
  const [stockProduct, setStockProduct] = useState(null)
  const [stockSaving, setStockSaving] = useState(false)
  const [stockError, setStockError] = useState('')

  async function saveProduct(productValues) {
    setSaving(true)
    setFormError('')
    setActionError('')
    setActionSuccess('')

    try {
      const savedProduct = editingProduct
        ? await updateAdminProduct(token, editingProduct.id, productValues)
        : await createAdminProduct(token, productValues)
      let availableCrateCount = editingProduct?.availableCrateCount ?? null
      if (!editingProduct) {
        try {
          availableCrateCount = await fetchAvailableCrateCount(token, savedProduct.id)
        } catch (stockError) {
          setActionError(
            `Product saved, but crate inventory could not be refreshed: ${stockError.message}`,
          )
        }
      }
      const productWithStock = { ...savedProduct, availableCrateCount }

      setProducts((current) => (
        editingProduct
          ? current.map((product) => product.id === savedProduct.id ? productWithStock : product)
          : [...current, productWithStock]
      ))
      setEditingProduct(null)
      setFormOpen(false)
    } catch (saveError) {
      setFormError(saveError.message || 'Unable to save product.')
    } finally {
      setSaving(false)
    }
  }

  async function toggleAvailability(product) {
    setAvailabilityProductId(product.id)
    setActionError('')
    setActionSuccess('')

    try {
      const updatedProduct = await updateAdminProductAvailability(
        token,
        product.id,
        !product.isAvailable,
      )
      setProducts((current) => current.map((item) => (
        item.id === product.id
          ? { ...updatedProduct, availableCrateCount: product.availableCrateCount }
          : item
      )))
    } catch (updateError) {
      setActionError(updateError.message || 'Unable to update product availability.')
    } finally {
      setAvailabilityProductId(null)
    }
  }

  async function addCrates(weightsKg) {
    setStockSaving(true)
    setStockError('')
    setActionError('')
    setActionSuccess('')

    try {
      const availableCrateCount = await addAdminProductCrates(
        token,
        stockProduct.id,
        weightsKg,
      )
      setProducts((current) => current.map((product) => (
        product.id === stockProduct.id
          ? { ...product, availableCrateCount }
          : product
      )))
      setActionSuccess(
        `Added ${weightsKg.length} ${weightsKg.length === 1 ? 'crate' : 'crates'} to ${stockProduct.name}. Available stock: ${availableCrateCount}.`,
      )
      setStockProduct(null)
    } catch (requestError) {
      setStockError(requestError.message || 'Unable to add stock.')
    } finally {
      setStockSaving(false)
    }
  }

  function startEditing(product) {
    setEditingProduct(product)
    setFormOpen(true)
    setFormError('')
  }

  function closeForm() {
    setEditingProduct(null)
    setFormOpen(false)
    setFormError('')
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <p className="max-w-2xl text-sm text-mute">
          Manage product details, grade, price per kilogram, minimum crate order, and availability. Available stock is read from crate inventory.
        </p>
        <button
          type="button"
          onClick={() => { setEditingProduct(null); setFormOpen(true); setFormError('') }}
          className="rounded-lg bg-gold px-4 py-2 text-sm font-semibold text-ink transition-colors hover:bg-gold-deep"
        >
          Add product
        </button>
      </div>

      {formOpen && (
        <ProductForm
          key={editingProduct?.id || 'new-product'}
          product={editingProduct}
          grades={grades.filter((grade) => grade.isActive)}
          onCancel={closeForm}
          onSave={saveProduct}
          saving={saving}
          error={formError}
        />
      )}
      <AnimatePresence>
        {stockProduct && (
          <motion.div
            key={stockProduct.id}
            className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
          >
            <StockForm
              product={stockProduct}
              saving={stockSaving}
              error={stockError}
              onCancel={() => { setStockProduct(null); setStockError('') }}
              onSubmit={addCrates}
            />
          </motion.div>
        )}
      </AnimatePresence>
      {actionError && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{actionError}</p>}
      {actionSuccess && <p role="status" className="rounded-lg border border-leaf/20 bg-leaf-soft p-3 text-sm text-leaf-deep">{actionSuccess}</p>}
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <p role="alert">{error}</p>
          <button type="button" onClick={retry} className="mt-2 font-semibold underline">Retry</button>
        </div>
      )}
      {loading ? (
        <p role="status" className="rounded-xl border border-line bg-white p-5 text-sm text-mute">Loading products and crate inventory...</p>
      ) : (
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-sm">
              <thead>
                <tr className="border-b border-line bg-surface text-left text-xs text-mute">
                  {['Product', 'Grade', 'Price per kg', 'Stock (crates)', 'Min. order', 'Available', 'Actions'].map((heading, index) => (
                    <th key={`${heading}-${index}`} className="whitespace-nowrap px-5 py-2.5 font-medium">{heading}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {products.map((product) => {
                  const gradeIndex = grades.findIndex((grade) => grade.id === product.gradeId)
                  const gradeLabel = product.gradeName || product.gradeCode || 'Grade not assigned'

                  return (
                    <tr key={product.id} className="border-b border-line last:border-0">
                      <td className="max-w-[230px] px-5 py-4">
                        <p className="font-semibold">{product.name}</p>
                        <p className="mt-1 truncate text-xs text-mute">{product.description || 'No description'}</p>
                      </td>
                      <td className="px-5 py-4">
                        <GradeBadge grade={gradeLabel} index={Math.max(gradeIndex, 0)} />
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 font-semibold">
                        {formatPeso(product.pricePerKilogram)}<span className="font-normal text-mute"> / kg</span>
                      </td>
                      <td className="whitespace-nowrap px-5 py-4">
                        {Number.isInteger(product.availableCrateCount)
                          ? product.availableCrateCount.toLocaleString('en-PH')
                          : '—'}
                      </td>
                      <td className="whitespace-nowrap px-5 py-4">
                        {product.minimumOrderQuantity} crates
                      </td>
                      <td className="px-5 py-4">
                        <button
                          type="button"
                          role="switch"
                          aria-checked={product.isAvailable}
                          aria-label={`${product.name} available`}
                          disabled={availabilityProductId === product.id}
                          onClick={() => toggleAvailability(product)}
                          className={`relative h-6 w-11 rounded-full transition-colors disabled:opacity-60 ${product.isAvailable ? 'bg-leaf' : 'bg-slate-300'}`}
                        >
                          <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all ${product.isAvailable ? 'left-[22px]' : 'left-0.5'}`} />
                        </button>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex flex-wrap gap-x-3 gap-y-1">
                          <button
                            type="button"
                            onClick={() => { setStockProduct(product); setStockError(''); setActionError(''); setActionSuccess('') }}
                            className="font-semibold text-leaf hover:underline"
                          >
                            Manage Stock
                          </button>
                          <button type="button" onClick={() => startEditing(product)} className="font-semibold text-leaf hover:underline">
                            Edit
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
                {!products.length && (
                  <tr>
                    <td colSpan="7" className="px-5 py-10 text-center text-sm text-mute">
                      No products yet. Add a product to get started.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  )
}
