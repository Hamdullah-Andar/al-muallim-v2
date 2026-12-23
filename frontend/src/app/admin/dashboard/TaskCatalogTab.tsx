'use client';

import React, { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import {
  createTaskCategoryAdmin,
  updateTaskCategoryAdmin,
  deleteTaskCategoryAdmin,
  createTaskTemplateAdmin,
  updateTaskTemplateAdmin,
  deleteTaskTemplateAdmin,
} from './actions';

interface TaskCatalogTabProps {
  initialCategories: any[];
  onFeedback: (msg: string) => void;
}

export default function TaskCatalogTab({
  initialCategories,
  onFeedback,
}: TaskCatalogTabProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  // New Category form
  const [catName, setCatName] = useState('');
  const [catScope, setCatScope] = useState<'both' | 'class' | 'personal'>('both');
  const [catAllowCustom, setCatAllowCustom] = useState(false);

  // Edit Category state
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [editCatName, setEditCatName] = useState('');
  const [editCatScope, setEditCatScope] = useState<'both' | 'class' | 'personal'>('both');
  const [editCatAllowCustom, setEditCatAllowCustom] = useState(false);

  // New Task Title form per category
  const [addingToCatId, setAddingToCatId] = useState<string | null>(null);
  const [tplTitle, setTplTitle] = useState('');
  const [tplTracking, setTplTracking] = useState<'checkbox' | 'counter' | 'percentage' | 'prayer_5' | 'reading'>('checkbox');
  const [tplTarget, setTplTarget] = useState<number>(1);
  const [tplUnit, setTplUnit] = useState('');

  // Edit Task Title state
  const [editingTplId, setEditingTplId] = useState<string | null>(null);
  const [editTplTitle, setEditTplTitle] = useState('');
  const [editTplTracking, setEditTplTracking] = useState<'checkbox' | 'counter' | 'percentage' | 'prayer_5' | 'reading'>('checkbox');
  const [editTplTarget, setEditTplTarget] = useState<number>(1);
  const [editTplUnit, setEditTplUnit] = useState('');

  const handleCreateCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!catName.trim()) return;
    startTransition(async () => {
      try {
        const res = await createTaskCategoryAdmin({
          name: catName.trim(),
          scope: catScope,
          allowCustomTitle: catAllowCustom,
        });
        setCatName('');
        setCatAllowCustom(false);
        setCatScope('both');
        onFeedback(res.message || 'Category created.');
        router.refresh();
      } catch (err: any) {
        onFeedback(err.message || 'Failed to create category.');
      }
    });
  };

  const handleSaveCategoryEdit = (id: string) => {
    startTransition(async () => {
      try {
        const res = await updateTaskCategoryAdmin(id, {
          name: editCatName.trim(),
          scope: editCatScope,
          allowCustomTitle: editCatAllowCustom,
        });
        setEditingCatId(null);
        onFeedback(res.message || 'Category updated.');
        router.refresh();
      } catch (err: any) {
        onFeedback(err.message || 'Failed to update category.');
      }
    });
  };

  const handleDeleteCategory = (id: string, name: string) => {
    if (!confirm(`Delete category "${name}" and all its task titles?`)) return;
    startTransition(async () => {
      try {
        const res = await deleteTaskCategoryAdmin(id);
        onFeedback(res.message || 'Category deleted.');
        router.refresh();
      } catch (err: any) {
        onFeedback(err.message || 'Failed to delete category.');
      }
    });
  };

  const handleAddTemplate = (categoryId: string) => {
    if (!tplTitle.trim()) return;
    startTransition(async () => {
      try {
        const res = await createTaskTemplateAdmin({
          categoryId,
          title: tplTitle.trim(),
          trackingType: tplTracking,
          defaultTarget: tplTracking === 'percentage' ? 0 : Number(tplTarget) || 1,
          unit: tplTracking === 'percentage' ? '%' : tplUnit.trim() || null,
        });
        setAddingToCatId(null);
        setTplTitle('');
        setTplTarget(1);
        setTplUnit('');
        onFeedback(res.message || 'Task title added.');
        router.refresh();
      } catch (err: any) {
        onFeedback(err.message || 'Failed to add task title.');
      }
    });
  };

  const handleSaveTemplateEdit = (id: string) => {
    startTransition(async () => {
      try {
        const res = await updateTaskTemplateAdmin(id, {
          title: editTplTitle.trim(),
          trackingType: editTplTracking,
          defaultTarget: editTplTracking === 'percentage' ? 0 : Number(editTplTarget) || 1,
          unit: editTplTracking === 'percentage' ? '%' : editTplUnit.trim() || null,
        });
        setEditingTplId(null);
        onFeedback(res.message || 'Task title updated.');
        router.refresh();
      } catch (err: any) {
        onFeedback(err.message || 'Failed to update task title.');
      }
    });
  };

  const handleDeleteTemplate = (id: string, title: string) => {
    if (!confirm(`Delete task title "${title}"?`)) return;
    startTransition(async () => {
      try {
        const res = await deleteTaskTemplateAdmin(id);
        onFeedback(res.message || 'Task title deleted.');
        router.refresh();
      } catch (err: any) {
        onFeedback(err.message || 'Failed to delete task title.');
      }
    });
  };

  return (
    <div className="space-y-6">
      {/* Add Category Card */}
      <form
        onSubmit={handleCreateCategory}
        className="bg-white dark:bg-black/40 p-6 rounded-2xl border border-black/5 dark:border-white/10 shadow-sm space-y-4"
      >
        <div>
          <h3 className="text-lg font-bold text-[#092B2B] dark:text-white">
            Create Task Category
          </h3>
          <p className="text-xs text-gray-500 mt-0.5">
            Define categories, allowed task titles, and tracking rules used in Teacher & Student modals.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
          <div>
            <label className="block text-xs font-bold text-gray-500 mb-1">Category Name</label>
            <input
              type="text"
              required
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              placeholder="e.g. Zikr, Munkarat, Tajweed"
              className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-white/10 bg-gray-50 dark:bg-black/40 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-500 mb-1">Available In</label>
            <select
              value={catScope}
              onChange={(e) => setCatScope(e.target.value as any)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-white/10 bg-gray-50 dark:bg-black/40 text-sm font-semibold"
            >
              <option value="both">Class & Personal</option>
              <option value="class">Class Assignments Only</option>
              <option value="personal">Personal Habits Only</option>
            </select>
          </div>

          <label className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl border border-gray-200 dark:border-white/10 bg-gray-50 dark:bg-black/40 cursor-pointer">
            <input
              type="checkbox"
              checked={catAllowCustom}
              onChange={(e) => setCatAllowCustom(e.target.checked)}
              className="w-4 h-4 accent-[#0a6c4c]"
            />
            <span className="text-xs font-bold text-[#092B2B] dark:text-white">
              Allow custom titles
            </span>
          </label>

          <button
            type="submit"
            disabled={isPending}
            className="px-5 py-2.5 rounded-xl bg-[#092B2B] hover:bg-[#0a3838] text-white text-sm font-bold transition-all disabled:opacity-50"
          >
            + Add Category
          </button>
        </div>
      </form>

      {/* Existing Categories & Templates */}
      <div className="space-y-4">
        {initialCategories.map((cat) => {
          const templates: any[] = cat.templates || [];
          const isEditingCat = editingCatId === cat.id;

          return (
            <div
              key={cat.id}
              className="bg-white dark:bg-black/40 rounded-2xl border border-black/5 dark:border-white/10 shadow-sm overflow-hidden"
            >
              {/* Category Header */}
              <div className="p-5 border-b border-gray-100 dark:border-white/5 flex flex-col md:flex-row md:items-center justify-between gap-3">
                {isEditingCat ? (
                  <div className="flex flex-wrap items-center gap-2 flex-1">
                    <input
                      type="text"
                      value={editCatName}
                      onChange={(e) => setEditCatName(e.target.value)}
                      className="px-3 py-1.5 rounded-lg border text-sm font-bold"
                    />
                    <select
                      value={editCatScope}
                      onChange={(e) => setEditCatScope(e.target.value as any)}
                      className="px-3 py-1.5 rounded-lg border text-xs font-bold"
                    >
                      <option value="both">Class & Personal</option>
                      <option value="class">Class Only</option>
                      <option value="personal">Personal Only</option>
                    </select>
                    <label className="flex items-center gap-1.5 text-xs font-bold px-2">
                      <input
                        type="checkbox"
                        checked={editCatAllowCustom}
                        onChange={(e) => setEditCatAllowCustom(e.target.checked)}
                      />
                      Allow custom
                    </label>
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => handleSaveCategoryEdit(cat.id)}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold"
                    >
                      Save
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingCatId(null)}
                      className="px-3 py-1.5 rounded-lg bg-gray-100 text-gray-600 text-xs font-bold"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h4 className="text-lg font-extrabold text-[#092B2B] dark:text-white">
                      {cat.name}
                    </h4>
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-sky-50 text-sky-700 uppercase">
                      {cat.scope === 'both' ? 'Class & Personal' : cat.scope}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                        cat.allowCustomTitle
                          ? 'bg-amber-50 text-amber-800'
                          : 'bg-emerald-50 text-emerald-700'
                      }`}
                    >
                      {cat.allowCustomTitle ? 'Custom Titles: ON' : 'Dropdown Only'}
                    </span>
                  </div>
                )}

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setAddingToCatId(addingToCatId === cat.id ? null : cat.id);
                      setTplTitle('');
                      setTplTracking('checkbox');
                      setTplTarget(1);
                      setTplUnit('');
                    }}
                    className="px-3 py-1.5 rounded-lg bg-[#0a6c4c] hover:bg-[#08553c] text-white text-xs font-bold"
                  >
                    + Add Task Title
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingCatId(cat.id);
                      setEditCatName(cat.name);
                      setEditCatScope(cat.scope || 'both');
                      setEditCatAllowCustom(Boolean(cat.allowCustomTitle));
                    }}
                    className="px-3 py-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-bold"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => handleDeleteCategory(cat.id, cat.name)}
                    className="px-3 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 text-xs font-bold"
                  >
                    Delete
                  </button>
                </div>
              </div>

              {/* Add Task Title Form */}
              {addingToCatId === cat.id && (
                <div className="p-4 bg-emerald-50/50 dark:bg-emerald-900/10 border-b border-emerald-100 flex flex-wrap gap-3 items-end">
                  <div className="flex-1 min-w-[180px]">
                    <label className="block text-[11px] font-bold text-gray-600 mb-1">
                      Task Title
                    </label>
                    <input
                      type="text"
                      value={tplTitle}
                      onChange={(e) => setTplTitle(e.target.value)}
                      placeholder="e.g. SubhanAllah, Avoid Munkarat"
                      className="w-full px-3 py-2 rounded-lg border border-gray-200 bg-white text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-gray-600 mb-1">
                      UI / Tracking Mode
                    </label>
                    <select
                      value={tplTracking}
                      onChange={(e) => setTplTracking(e.target.value as any)}
                      className="px-3 py-2 rounded-lg border border-gray-200 bg-white text-sm font-semibold"
                    >
                      <option value="checkbox">Done / Not Done (Checkbox)</option>
                      <option value="counter">Target Number (Counter)</option>
                      <option value="percentage">Percentage (100% → 0%)</option>
                      <option value="prayer_5">5-Time Daily Prayer (Fajr–Isha)</option>
                      <option value="reading">Reading / Library Resource</option>
                    </select>
                  </div>
                  {tplTracking === 'counter' && (
                    <>
                      <div className="w-24">
                        <label className="block text-[11px] font-bold text-gray-600 mb-1">
                          Target
                        </label>
                        <input
                          type="number"
                          min={1}
                          value={tplTarget}
                          onChange={(e) => setTplTarget(Number(e.target.value))}
                          className="w-full px-3 py-2 rounded-lg border border-gray-200 bg-white text-sm"
                        />
                      </div>
                      <div className="w-28">
                        <label className="block text-[11px] font-bold text-gray-600 mb-1">
                          Unit
                        </label>
                        <input
                          type="text"
                          value={tplUnit}
                          onChange={(e) => setTplUnit(e.target.value)}
                          placeholder="Times / Ayah"
                          className="w-full px-3 py-2 rounded-lg border border-gray-200 bg-white text-sm"
                        />
                      </div>
                    </>
                  )}
                  <button
                    type="button"
                    disabled={isPending || !tplTitle.trim()}
                    onClick={() => handleAddTemplate(cat.id)}
                    className="px-4 py-2 rounded-lg bg-[#092B2B] text-white text-xs font-bold disabled:opacity-50"
                  >
                    Save Task
                  </button>
                </div>
              )}

              {/* Task Titles List */}
              <div className="divide-y divide-gray-100 dark:divide-white/5">
                {templates.length === 0 ? (
                  <p className="px-5 py-4 text-xs text-gray-400">
                    No preset task titles yet.{cat.allowCustomTitle ? ' Users can enter custom titles.' : ''}
                  </p>
                ) : (
                  templates.map((tpl) => {
                    const isEditingTpl = editingTplId === tpl.id;
                    return (
                      <div
                        key={tpl.id}
                        className="px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                      >
                        {isEditingTpl ? (
                          <div className="flex flex-wrap items-center gap-2 flex-1">
                            <input
                              type="text"
                              value={editTplTitle}
                              onChange={(e) => setEditTplTitle(e.target.value)}
                              className="px-3 py-1.5 rounded-lg border text-sm font-semibold"
                            />
                            <select
                              value={editTplTracking}
                              onChange={(e) => setEditTplTracking(e.target.value as any)}
                              className="px-3 py-1.5 rounded-lg border text-xs font-semibold"
                            >
                              <option value="checkbox">Done / Not Done (Checkbox)</option>
                              <option value="counter">Target Number (Counter)</option>
                              <option value="percentage">Percentage (100% → 0%)</option>
                              <option value="prayer_5">5-Time Daily Prayer (Fajr–Isha)</option>
                              <option value="reading">Reading / Library Resource</option>
                            </select>
                            {editTplTracking === 'counter' && (
                              <>
                                <input
                                  type="number"
                                  min={1}
                                  value={editTplTarget}
                                  onChange={(e) => setEditTplTarget(Number(e.target.value))}
                                  className="w-20 px-2 py-1.5 rounded-lg border text-xs"
                                />
                                <input
                                  type="text"
                                  value={editTplUnit}
                                  onChange={(e) => setEditTplUnit(e.target.value)}
                                  placeholder="Unit"
                                  className="w-24 px-2 py-1.5 rounded-lg border text-xs"
                                />
                              </>
                            )}
                            <button
                              type="button"
                              disabled={isPending}
                              onClick={() => handleSaveTemplateEdit(tpl.id)}
                              className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold"
                            >
                              Save
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingTplId(null)}
                              className="px-3 py-1.5 rounded-lg bg-gray-100 text-gray-600 text-xs font-bold"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <div>
                            <span className="font-bold text-sm text-[#092B2B] dark:text-white">
                              {tpl.title}
                            </span>
                            <span className="ml-3 text-xs text-gray-500">
                              {tpl.trackingType === 'counter'
                                ? `Target Number (${tpl.defaultTarget} ${tpl.unit || 'Times'})`
                                : tpl.trackingType === 'percentage'
                                  ? 'Percentage (100% → 0%)'
                                  : tpl.trackingType === 'prayer_5'
                                    ? '5-Time Daily Prayer (Fajr–Isha)'
                                    : tpl.trackingType === 'reading'
                                      ? 'Reading / Library Resource'
                                      : 'Done / Not Done (Checkbox)'}
                            </span>
                          </div>
                        )}

                        {!isEditingTpl && (
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingTplId(tpl.id);
                                setEditTplTitle(tpl.title);
                                setEditTplTracking(tpl.trackingType || 'checkbox');
                                setEditTplTarget(tpl.defaultTarget ?? 1);
                                setEditTplUnit(tpl.unit || '');
                              }}
                              className="px-2.5 py-1 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-bold"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              disabled={isPending}
                              onClick={() => handleDeleteTemplate(tpl.id, tpl.title)}
                              className="px-2.5 py-1 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 text-xs font-bold"
                            >
                              Delete
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
