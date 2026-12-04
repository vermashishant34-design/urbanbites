import { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Edit3,
  FolderOpen,
  Layers,
  Loader2,
  Plus,
  Search,
  Trash2,
  Upload,
  UtensilsCrossed,
  X,
  XCircle,
} from 'lucide-react';

import { SafeImage } from '../../components/ui/SafeImage.jsx';
import {
  createCategoryRequest,
  createFoodItemRequest,
  deleteCategoryRequest,
  deleteFoodItemRequest,
  fetchAdminCategoriesRequest,
  fetchAdminMenuRequest,
  updateCategoryRequest,
  updateFoodAvailabilityRequest,
  updateFoodItemRequest,
  uploadMenuImageRequest,
} from '../../features/admin/api/adminApi.js';
import { extractApiErrorMessage } from '../../features/auth/api/authApi.js';
import { cx } from '../../lib/cx.js';

const EMPTY_FORM = {
  name: '',
  description: '',
  price: '',
  category: '',
  prepTime: '15-20 mins',
  isVeg: true,
  isAvailable: true,
  image: '',
};

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.readAsDataURL(file);
  });
}

export function AdminMenuPage() {
  const [overview, setOverview] = useState({
    totalItems: 0,
    availableItems: 0,
    outOfStockItems: 0,
    totalCategories: 0,
  });
  const [dishes, setDishes] = useState([]);
  const [categories, setCategories] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [availabilityFilter, setAvailabilityFilter] = useState('all');
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState('');

  // Add / Edit modal state
  const [formOpen, setFormOpen] = useState(false);
  const [editingDish, setEditingDish] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [uploadingImage, setUploadingImage] = useState(false);
  const [savingDish, setSavingDish] = useState(false);

  // Delete food confirmation modal
  const [deleteTarget, setDeleteTarget] = useState(null);

  // Category management state
  const [newCategoryName, setNewCategoryName] = useState('');
  const [categoryError, setCategoryError] = useState('');
  const [editingCatId, setEditingCatId] = useState('');
  const [editingCatName, setEditingCatName] = useState('');
  const [deletingCat, setDeletingCat] = useState(null);
  const [reassignTarget, setReassignTarget] = useState('');

  const loadMenuData = useCallback(async () => {
    try {
      const [menuData, catData] = await Promise.all([
        fetchAdminMenuRequest({
          search,
          category: categoryFilter,
          availability: availabilityFilter,
          page,
          limit: 12,
        }),
        fetchAdminCategoriesRequest(),
      ]);

      setOverview(
        menuData.overview ?? {
          totalItems: 0,
          availableItems: 0,
          outOfStockItems: 0,
          totalCategories: 0,
        }
      );
      setDishes(menuData.dishes ?? []);
      setPagination(menuData.pagination ?? { page: 1, totalPages: 1, total: 0 });
      setCategories(catData.categories ?? []);
      setError('');
    } catch {
      setError('Unable to load menu management data.');
    } finally {
      setLoading(false);
    }
  }, [search, categoryFilter, availabilityFilter, page]);

  useEffect(() => {
    loadMenuData();
  }, [loadMenuData]);

  const openAddModal = () => {
    setEditingDish(null);
    setForm({
      ...EMPTY_FORM,
      category: categories[0]?.slug || 'burgers',
    });
    setFormError('');
    setFormOpen(true);
  };

  const openEditModal = (dish) => {
    setEditingDish(dish);
    setForm({
      name: dish.name || '',
      description: dish.description || '',
      price: String(dish.price ?? ''),
      category: dish.category || categories[0]?.slug || '',
      prepTime: dish.prepTime || '15-20 mins',
      isVeg: dish.isVeg !== false,
      isAvailable: dish.isAvailable !== false,
      image: dish.image || '',
    });
    setFormError('');
    setFormOpen(true);
  };

  const handleImageUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setFormError('Please select a JPEG, PNG, or WEBP image.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setFormError('Image must be 2 MB or smaller.');
      return;
    }

    setUploadingImage(true);
    setFormError('');
    try {
      const dataUrl = await readFileAsDataUrl(file);
      const res = await uploadMenuImageRequest({
        filename: file.name,
        mimeType: file.type,
        data: dataUrl,
      });
      setForm((prev) => ({ ...prev, image: res.imageUrl }));
    } catch (err) {
      setFormError(extractApiErrorMessage(err, 'Unable to upload image.'));
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSaveDish = async (event) => {
    event.preventDefault();
    setFormError('');

    const trimmedName = form.name.trim();
    const numericPrice = Number(form.price);
    if (trimmedName.length < 2) {
      setFormError('Food name must be at least 2 characters.');
      return;
    }
    if (!Number.isFinite(numericPrice) || numericPrice < 1) {
      setFormError('Please enter a valid price of ₹1 or more.');
      return;
    }
    if (!form.category) {
      setFormError('Please select a category.');
      return;
    }
    if (!form.image.trim()) {
      setFormError('Please upload a food image.');
      return;
    }

    setSavingDish(true);
    try {
      const payload = {
        name: trimmedName,
        description: form.description.trim(),
        price: numericPrice,
        category: form.category,
        prepTime: form.prepTime.trim() || '15-20 mins',
        isVeg: Boolean(form.isVeg),
        isAvailable: Boolean(form.isAvailable),
        image: form.image.trim(),
      };

      if (editingDish) {
        await updateFoodItemRequest(editingDish._id || editingDish.id, payload);
      } else {
        await createFoodItemRequest(payload);
      }
      setFormOpen(false);
      await loadMenuData();
    } catch (err) {
      setFormError(extractApiErrorMessage(err, 'Unable to save food item.'));
    } finally {
      setSavingDish(false);
    }
  };

  const handleToggleAvailability = async (dish) => {
    const id = dish._id || dish.id;
    setBusyId(id);
    setError('');
    try {
      await updateFoodAvailabilityRequest(id, dish.isAvailable === false);
      await loadMenuData();
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Unable to update availability.'));
    } finally {
      setBusyId('');
    }
  };

  const handleConfirmDeleteDish = async () => {
    if (!deleteTarget) return;
    const id = deleteTarget._id || deleteTarget.id;
    setBusyId(id);
    setError('');
    try {
      await deleteFoodItemRequest(id);
      setDeleteTarget(null);
      await loadMenuData();
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Unable to remove food item.'));
    } finally {
      setBusyId('');
    }
  };

  const handleCreateCategory = async (event) => {
    event.preventDefault();
    setCategoryError('');
    if (newCategoryName.trim().length < 2) {
      setCategoryError('Category name must be at least 2 characters.');
      return;
    }
    try {
      await createCategoryRequest({ name: newCategoryName.trim() });
      setNewCategoryName('');
      await loadMenuData();
    } catch (err) {
      setCategoryError(extractApiErrorMessage(err, 'Unable to create category.'));
    }
  };

  const handleSaveCategoryName = async (catId) => {
    setCategoryError('');
    if (editingCatName.trim().length < 2) {
      setCategoryError('Category name must be at least 2 characters.');
      return;
    }
    try {
      await updateCategoryRequest(catId, { name: editingCatName.trim() });
      setEditingCatId('');
      setEditingCatName('');
      await loadMenuData();
    } catch (err) {
      setCategoryError(extractApiErrorMessage(err, 'Unable to update category.'));
    }
  };

  const openDeleteCategoryModal = (cat) => {
    const fallbackTarget = categories.find((c) => c.slug !== cat.slug)?.slug || '';
    setReassignTarget(fallbackTarget);
    setDeletingCat(cat);
  };

  const handleConfirmDeleteCategory = async () => {
    if (!deletingCat) return;
    setCategoryError('');
    try {
      await deleteCategoryRequest(
        deletingCat._id,
        deletingCat.itemCount > 0 ? reassignTarget : ''
      );
      setDeletingCat(null);
      await loadMenuData();
    } catch (err) {
      setCategoryError(extractApiErrorMessage(err, 'Unable to delete category.'));
    }
  };

  const overviewCards = [
    { label: 'Total Food Items', value: overview.totalItems, icon: UtensilsCrossed },
    { label: 'Available Items', value: overview.availableItems, icon: CheckCircle2 },
    { label: 'Out of Stock', value: overview.outOfStockItems, icon: XCircle },
    { label: 'Total Categories', value: overview.totalCategories, icon: Layers },
  ];

  const categoryLabelBySlug = new Map(categories.map((c) => [c.slug, c.name]));

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-ink">Menu Management</h1>
          <p className="mt-1 text-sm text-ink-muted">
            Manage dishes, pricing, stock availability, and menu categories in real time.
          </p>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center gap-2 rounded-full bg-brand px-5 py-2.5 text-sm font-semibold text-cream shadow-md shadow-brand/20 transition-colors hover:bg-brand/90"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add Food Item
        </button>
      </div>

      {/* Overview Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {overviewCards.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="card-surface rounded-2xl bg-white p-5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                  {card.label}
                </p>
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand/10 text-brand">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>
              <p className="mt-3 font-display text-3xl font-bold text-ink">{card.value}</p>
            </div>
          );
        })}
      </div>

      {error ? (
        <div
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
        >
          {error}
        </div>
      ) : null}

      {/* Filters & Food Table */}
      <div className="space-y-4">
        <div className="card-surface space-y-4 rounded-2xl bg-white p-4 sm:p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <label htmlFor="admin-menu-search" className="sr-only">
                Search food items
              </label>
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
                aria-hidden="true"
              />
              <input
                id="admin-menu-search"
                type="search"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search food by name..."
                className="w-full rounded-xl border border-black/10 bg-white py-2.5 pl-10 pr-4 text-sm text-ink placeholder:text-ink-muted/70 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
              />
            </div>

            <div className="flex flex-wrap gap-3">
              <select
                aria-label="Filter by category"
                value={categoryFilter}
                onChange={(e) => {
                  setCategoryFilter(e.target.value);
                  setPage(1);
                }}
                className="rounded-xl border border-black/10 bg-white px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
              >
                <option value="all">All Categories</option>
                {categories.map((cat) => (
                  <option key={cat.slug} value={cat.slug}>
                    {cat.name}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by availability"
                value={availabilityFilter}
                onChange={(e) => {
                  setAvailabilityFilter(e.target.value);
                  setPage(1);
                }}
                className="rounded-xl border border-black/10 bg-white px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
              >
                <option value="all">All Availability</option>
                <option value="available">Available</option>
                <option value="out_of_stock">Out of Stock</option>
              </select>
            </div>
          </div>
        </div>

        <div className="card-surface overflow-hidden rounded-2xl bg-white">
          {loading ? (
            <div className="p-8 text-center text-sm text-ink-muted">Loading menu items...</div>
          ) : dishes.length === 0 ? (
            <div className="p-10 text-center">
              <UtensilsCrossed className="mx-auto h-8 w-8 text-ink-muted/60" aria-hidden="true" />
              <p className="mt-3 text-sm font-semibold text-ink">No matching food items</p>
              <p className="mt-1 text-xs text-ink-muted">
                Try adjusting your search or add a new dish to the menu.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-black/[0.06] bg-cream/60 text-xs font-semibold uppercase tracking-wider text-ink-muted">
                  <tr>
                    <th className="px-5 py-3.5">Food</th>
                    <th className="px-5 py-3.5">Category</th>
                    <th className="px-5 py-3.5">Price</th>
                    <th className="px-5 py-3.5">Type</th>
                    <th className="px-5 py-3.5">Availability</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/[0.05]">
                  {dishes.map((dish) => {
                    const id = dish._id || dish.id;
                    const available = dish.isAvailable !== false;
                    return (
                      <tr key={id} className="hover:bg-cream/30">
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-3">
                            <SafeImage
                              src={dish.image}
                              alt={dish.name}
                              className="h-12 w-12 shrink-0 rounded-xl object-cover ring-1 ring-black/10"
                            />
                            <div className="min-w-0">
                              <p className="truncate font-semibold text-ink">{dish.name}</p>
                              <p className="truncate text-xs text-ink-muted">
                                {dish.prepTime || '15-20 mins'}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-5 py-3.5 capitalize text-ink">
                          {categoryLabelBySlug.get(dish.category) || dish.category}
                        </td>
                        <td className="px-5 py-3.5 font-semibold text-ink">₹{dish.price}</td>
                        <td className="px-5 py-3.5">
                          <span
                            className={cx(
                              'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold',
                              dish.isVeg
                                ? 'bg-emerald-50 text-emerald-800'
                                : 'bg-red-50 text-red-800'
                            )}
                          >
                            <span
                              className={cx(
                                'h-2 w-2 rounded-full',
                                dish.isVeg ? 'bg-emerald-600' : 'bg-red-600'
                              )}
                            />
                            {dish.isVeg ? 'Veg' : 'Non-Veg'}
                          </span>
                        </td>
                        <td className="px-5 py-3.5">
                          <button
                            type="button"
                            disabled={busyId === id}
                            onClick={() => handleToggleAvailability(dish)}
                            aria-label={`Toggle availability for ${dish.name}`}
                            className={cx(
                              'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition-colors',
                              available
                                ? 'bg-brand/10 text-brand hover:bg-brand/20'
                                : 'bg-amber-50 text-amber-800 hover:bg-amber-100'
                            )}
                          >
                            {available ? 'Available' : 'Out of Stock'}
                          </button>
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <div className="inline-flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => openEditModal(dish)}
                              aria-label={`Edit ${dish.name}`}
                              className="inline-flex items-center gap-1 rounded-full border border-black/10 px-3 py-1.5 text-xs font-semibold text-ink hover:border-brand hover:text-brand"
                            >
                              <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(dish)}
                              aria-label={`Delete ${dish.name}`}
                              className="inline-flex items-center gap-1 rounded-full border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {pagination.totalPages > 1 ? (
            <div className="flex items-center justify-between border-t border-black/[0.06] px-5 py-3 text-xs text-ink-muted">
              <span>
                Page {pagination.page} of {pagination.totalPages} ({pagination.total} items)
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={pagination.page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="rounded-full border border-black/10 px-3 py-1 font-semibold text-ink disabled:opacity-40"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
                  className="rounded-full border border-black/10 px-3 py-1 font-semibold text-ink disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          ) : null}
        </div>
      </div>

      {/* Category Management */}
      <div className="card-surface rounded-2xl bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-black/[0.06] pb-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand/10 text-brand">
              <FolderOpen className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-display text-xl font-bold text-ink">Category Management</h2>
              <p className="text-xs text-ink-muted">
                Organize menu sections and safely reassign dishes before removing categories.
              </p>
            </div>
          </div>

          <form onSubmit={handleCreateCategory} className="flex w-full flex-wrap gap-2 sm:w-auto">
            <label htmlFor="new-category-name" className="sr-only">
              New category name
            </label>
            <input
              id="new-category-name"
              type="text"
              value={newCategoryName}
              onChange={(e) => setNewCategoryName(e.target.value)}
              placeholder="New category name..."
              className="min-w-0 flex-1 rounded-xl border border-black/10 bg-white px-3.5 py-2 text-sm text-ink placeholder:text-ink-muted/70 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20 sm:w-48 sm:flex-none"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-full bg-brand px-4 py-2 text-xs font-semibold text-cream hover:bg-brand/90 sm:text-sm"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add Category
            </button>
          </form>
        </div>

        {categoryError ? (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-800"
          >
            {categoryError}
          </div>
        ) : null}

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((cat) => (
            <div
              key={cat._id || cat.slug}
              className="flex items-center justify-between gap-3 rounded-xl border border-black/[0.08] bg-cream/40 px-4 py-3"
            >
              {editingCatId === cat._id ? (
                <div className="flex flex-1 items-center gap-2">
                  <input
                    type="text"
                    value={editingCatName}
                    onChange={(e) => setEditingCatName(e.target.value)}
                    aria-label="Edit category name"
                    className="min-w-0 flex-1 rounded-lg border border-black/15 bg-white px-2.5 py-1 text-sm text-ink focus:border-brand focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => handleSaveCategoryName(cat._id)}
                    className="rounded-full bg-brand px-3 py-1 text-xs font-semibold text-cream"
                  >
                    Save
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingCatId('')}
                    className="text-xs font-semibold text-ink-muted"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-ink">{cat.name}</p>
                    <p className="text-xs text-ink-muted">
                      {cat.itemCount ?? 0} {(cat.itemCount ?? 0) === 1 ? 'dish' : 'dishes'}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingCatId(cat._id);
                        setEditingCatName(cat.name);
                        setCategoryError('');
                      }}
                      aria-label={`Edit category ${cat.name}`}
                      className="rounded-full p-1.5 text-ink-muted hover:bg-white hover:text-brand"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => openDeleteCategoryModal(cat)}
                      aria-label={`Delete category ${cat.name}`}
                      className="rounded-full p-1.5 text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Add / Edit Food Modal */}
      {formOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="food-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-black/[0.06] pb-3">
              <h2 id="food-modal-title" className="font-display text-2xl font-bold text-ink">
                {editingDish ? 'Edit Food Item' : 'Add Food Item'}
              </h2>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                aria-label="Close modal"
                className="rounded-full p-1.5 text-ink-muted hover:bg-cream"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveDish} className="mt-4 space-y-4">
              {formError ? (
                <div
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800"
                >
                  {formError}
                </div>
              ) : null}

              <div>
                <label htmlFor="dish-name" className="block text-xs font-semibold text-ink">
                  Food Name *
                </label>
                <input
                  id="dish-name"
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                  placeholder="e.g. Truffle Mushroom Burger"
                  className="mt-1 w-full rounded-xl border border-black/10 px-3.5 py-2 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
                />
              </div>

              <div>
                <label htmlFor="dish-desc" className="block text-xs font-semibold text-ink">
                  Description
                </label>
                <textarea
                  id="dish-desc"
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                  placeholder="Short description of ingredients and preparation..."
                  className="mt-1 w-full rounded-xl border border-black/10 px-3.5 py-2 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="dish-price" className="block text-xs font-semibold text-ink">
                    Price (₹) *
                  </label>
                  <input
                    id="dish-price"
                    type="number"
                    min="1"
                    step="1"
                    value={form.price}
                    onChange={(e) => setForm((p) => ({ ...p, price: e.target.value }))}
                    placeholder="249"
                    className="mt-1 w-full rounded-xl border border-black/10 px-3.5 py-2 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
                  />
                </div>

                <div>
                  <label htmlFor="dish-category" className="block text-xs font-semibold text-ink">
                    Category *
                  </label>
                  <select
                    id="dish-category"
                    value={form.category}
                    onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-black/10 bg-white px-3.5 py-2 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
                  >
                    {categories.map((cat) => (
                      <option key={cat.slug} value={cat.slug}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="dish-prep" className="block text-xs font-semibold text-ink">
                    Preparation Time
                  </label>
                  <input
                    id="dish-prep"
                    type="text"
                    value={form.prepTime}
                    onChange={(e) => setForm((p) => ({ ...p, prepTime: e.target.value }))}
                    placeholder="15-20 mins"
                    className="mt-1 w-full rounded-xl border border-black/10 px-3.5 py-2 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
                  />
                </div>

                <div>
                  <span className="block text-xs font-semibold text-ink">Dietary Type</span>
                  <div className="mt-1 flex gap-2">
                    <button
                      type="button"
                      onClick={() => setForm((p) => ({ ...p, isVeg: true }))}
                      className={cx(
                        'flex-1 rounded-xl border px-3 py-2 text-xs font-semibold',
                        form.isVeg
                          ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                          : 'border-black/10 text-ink-muted'
                      )}
                    >
                      Veg
                    </button>
                    <button
                      type="button"
                      onClick={() => setForm((p) => ({ ...p, isVeg: false }))}
                      className={cx(
                        'flex-1 rounded-xl border px-3 py-2 text-xs font-semibold',
                        !form.isVeg
                          ? 'border-red-600 bg-red-50 text-red-800'
                          : 'border-black/10 text-ink-muted'
                      )}
                    >
                      Non-Veg
                    </button>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink">Food Image *</label>
                <div className="mt-1.5 flex items-center gap-4">
                  {form.image ? (
                    <SafeImage
                      src={form.image}
                      alt="Dish preview"
                      className="h-16 w-16 shrink-0 rounded-xl object-cover ring-1 ring-black/10"
                    />
                  ) : null}
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-black/15 bg-cream/60 px-4 py-2 text-xs font-semibold text-ink hover:border-brand">
                    <Upload className="h-4 w-4 text-brand" aria-hidden="true" />
                    {uploadingImage ? 'Uploading...' : 'Upload Image (JPEG/PNG/WEBP)'}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleImageUpload}
                      className="sr-only"
                    />
                  </label>
                </div>
                <input
                  type="text"
                  aria-label="Image URL"
                  value={form.image}
                  onChange={(e) => setForm((p) => ({ ...p, image: e.target.value }))}
                  placeholder="/api/uploads/menu/... or /api/ide/v1/text_to_image?key=..."
                  className="mt-2 w-full rounded-xl border border-black/10 px-3.5 py-2 text-xs text-ink-muted focus:border-brand focus:outline-none"
                />
              </div>

              <label className="flex items-center gap-2.5 text-sm font-medium text-ink">
                <input
                  type="checkbox"
                  checked={form.isAvailable}
                  onChange={(e) => setForm((p) => ({ ...p, isAvailable: e.target.checked }))}
                  className="h-4 w-4 rounded border-black/20 text-brand focus:ring-brand"
                />
                Available for ordering
              </label>

              <div className="flex justify-end gap-3 border-t border-black/[0.06] pt-4">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="rounded-full border border-black/10 px-5 py-2 text-sm font-semibold text-ink"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingDish || uploadingImage}
                  className="inline-flex items-center gap-2 rounded-full bg-brand px-5 py-2 text-sm font-semibold text-cream hover:bg-brand/90 disabled:opacity-60"
                >
                  {savingDish ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                  {editingDish ? 'Save Changes' : 'Create Food Item'}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {/* Delete Food Confirmation Modal */}
      {deleteTarget ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-food-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <h2 id="delete-food-title" className="font-display text-xl font-bold text-ink">
              Remove Food Item?
            </h2>
            <p className="mt-2 text-sm text-ink-muted">
              Are you sure you want to remove <strong>{deleteTarget.name}</strong> from the
              active menu? Historical customer orders will remain intact.
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-full border border-black/10 px-4 py-2 text-sm font-semibold text-ink"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteDish}
                className="rounded-full bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Delete Category Modal */}
      {deletingCat ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-cat-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <h2 id="delete-cat-title" className="font-display text-xl font-bold text-ink">
              Delete Category
            </h2>
            {deletingCat.itemCount > 0 ? (
              <div className="mt-2 space-y-3 text-sm text-ink-muted">
                <p>
                  <strong>{deletingCat.name}</strong> currently has{' '}
                  <strong>{deletingCat.itemCount}</strong> food item(s). Choose a category to
                  reassign them to before deleting:
                </p>
                <select
                  aria-label="Reassign dishes to category"
                  value={reassignTarget}
                  onChange={(e) => setReassignTarget(e.target.value)}
                  className="w-full rounded-xl border border-black/10 bg-white px-3.5 py-2 text-sm text-ink"
                >
                  {categories
                    .filter((c) => c.slug !== deletingCat.slug)
                    .map((c) => (
                      <option key={c.slug} value={c.slug}>
                        {c.name}
                      </option>
                    ))}
                </select>
              </div>
            ) : (
              <p className="mt-2 text-sm text-ink-muted">
                Are you sure you want to delete <strong>{deletingCat.name}</strong>?
              </p>
            )}
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setDeletingCat(null)}
                className="rounded-full border border-black/10 px-4 py-2 text-sm font-semibold text-ink"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deletingCat.itemCount > 0 && !reassignTarget}
                onClick={handleConfirmDeleteCategory}
                className="rounded-full bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800 disabled:opacity-50"
              >
                Delete Category
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export default AdminMenuPage;
