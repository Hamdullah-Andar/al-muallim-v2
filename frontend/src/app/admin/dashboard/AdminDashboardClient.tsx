'use client';

import React, { useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Legend,
} from 'recharts';
import {
  approveTeacher,
  toggleUserStatus,
  toggleAssignmentActiveAdmin,
  deleteAssignmentAdminAction,
  toggleClassActiveAdmin,
} from './actions';
import TaskCatalogTab from './TaskCatalogTab';
import SupportInboxTab from './SupportInboxTab';

interface AdminDashboardClientProps {
  adminName: string;
  stats: {
    totalUsers: number;
    totalStudents: number;
    totalTeachers: number;
    pendingTeachersCount: number;
    totalClasses: number;
    totalAssignments: number;
  };
  users: any[];
  classes: any[];
  assignments: any[];
  analytics?: any;
  taskCatalog?: any[];
  supportMessages?: any[];
}

export default function AdminDashboardClient({
  adminName,
  stats,
  users,
  classes,
  assignments,
  analytics,
  taskCatalog = [],
  supportMessages = [],
}: AdminDashboardClientProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<'approvals' | 'users' | 'classes' | 'assignments' | 'catalog' | 'support' | 'analytics'>(
    stats.pendingTeachersCount > 0 ? 'approvals' : 'users'
  );
  const [roleFilter, setRoleFilter] = useState<'all' | 'student' | 'teacher' | 'admin'>('all');
  const [assignmentScopeFilter, setAssignmentScopeFilter] = useState<'all' | 'class' | 'personal'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const pendingTeachers = users.filter((u) => u.role === 'teacher' && !u.isApproved);

  const filteredUsers = users.filter((u) => {
    const matchesRole = roleFilter === 'all' || u.role === roleFilter;
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      u.name?.toLowerCase().includes(q) ||
      u.email?.toLowerCase().includes(q);
    return matchesRole && matchesSearch;
  });

  const handleApprove = (userId: string, approved: boolean) => {
    setFeedback(null);
    startTransition(async () => {
      try {
        const res = await approveTeacher(userId, approved);
        setFeedback(res.message || 'Updated teacher approval status.');
        router.refresh();
      } catch (err: any) {
        setFeedback(err.message || 'Failed to update teacher status.');
      }
    });
  };

  const handleToggleActive = (userId: string, nextActive: boolean) => {
    setFeedback(null);
    startTransition(async () => {
      try {
        const res = await toggleUserStatus(userId, nextActive);
        setFeedback(res.message || 'Updated user account status.');
        router.refresh();
      } catch (err: any) {
        setFeedback(err.message || 'Failed to update user status.');
      }
    });
  };

  const handleToggleAssignment = (assignmentId: string, nextActive: boolean) => {
    setFeedback(null);
    startTransition(async () => {
      try {
        const res = await toggleAssignmentActiveAdmin(assignmentId, nextActive);
        setFeedback(res.message || 'Updated assignment status.');
        router.refresh();
      } catch (err: any) {
        setFeedback(err.message || 'Failed to update assignment.');
      }
    });
  };

  const handleDeleteAssignment = (assignmentId: string, title: string) => {
    if (!confirm(`Permanently delete "${title}"? This cannot be undone.`)) return;
    setFeedback(null);
    startTransition(async () => {
      try {
        const res = await deleteAssignmentAdminAction(assignmentId);
        setFeedback(res.message || 'Deleted assignment.');
        router.refresh();
      } catch (err: any) {
        setFeedback(err.message || 'Failed to delete assignment.');
      }
    });
  };

  const handleToggleClass = (classId: string, nextActive: boolean) => {
    setFeedback(null);
    startTransition(async () => {
      try {
        const res = await toggleClassActiveAdmin(classId, nextActive);
        setFeedback(res.message || 'Updated classroom status.');
        router.refresh();
      } catch (err: any) {
        setFeedback(err.message || 'Failed to update classroom.');
      }
    });
  };

  const filteredAssignments = assignments.filter((a) => {
    if (assignmentScopeFilter === 'class') return Boolean(a.classId);
    if (assignmentScopeFilter === 'personal') return !a.classId;
    return true;
  });

  return (
    <div className="max-w-7xl mx-auto p-6 md:p-10 font-sans">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <p className="text-[11px] font-bold text-[#0a6c4c] uppercase tracking-widest mb-1">
            ADMINISTRATION / CONTROL CENTER
          </p>
          <h1 className="text-3xl font-extrabold text-[#092B2B] dark:text-white tracking-tight">
            Assalamu Alaikum, {adminName.split(' ')[0]}
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Approve teachers, manage students & rosters, and oversee classrooms and assignments.
          </p>
        </div>

        <Link
          href="/teacher/dashboard"
          className="px-5 py-2.5 bg-[#092B2B] hover:bg-[#0a3838] text-white rounded-xl font-bold text-sm transition-all shadow-sm self-start md:self-auto"
        >
          Open Teacher Portal →
        </Link>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
        <div className="bg-white dark:bg-black/40 p-5 rounded-2xl border border-black/5 dark:border-white/5 shadow-sm border-l-4 border-l-amber-500">
          <p className="text-[11px] font-bold text-gray-400 uppercase tracking-widest mb-1">
            Pending Approvals
          </p>
          <h3 className="text-3xl font-extrabold text-[#092B2B] dark:text-white">
            {stats.pendingTeachersCount}
          </h3>
          <p className="text-xs text-gray-500 mt-1">Teachers awaiting review</p>
        </div>

        <div className="bg-white dark:bg-black/40 p-5 rounded-2xl border border-black/5 dark:border-white/5 shadow-sm border-l-4 border-l-[#0a6c4c]">
          <p className="text-[11px] font-bold text-gray-400 uppercase tracking-widest mb-1">
            Students & Teachers
          </p>
          <h3 className="text-3xl font-extrabold text-[#092B2B] dark:text-white">
            {stats.totalStudents} / {stats.totalTeachers}
          </h3>
          <p className="text-xs text-gray-500 mt-1">{stats.totalUsers} total accounts</p>
        </div>

        <div className="bg-white dark:bg-black/40 p-5 rounded-2xl border border-black/5 dark:border-white/5 shadow-sm border-l-4 border-l-sky-500">
          <p className="text-[11px] font-bold text-gray-400 uppercase tracking-widest mb-1">
            Classrooms
          </p>
          <h3 className="text-3xl font-extrabold text-[#092B2B] dark:text-white">
            {stats.totalClasses}
          </h3>
          <p className="text-xs text-gray-500 mt-1">Active academy courses</p>
        </div>

        <div className="bg-white dark:bg-black/40 p-5 rounded-2xl border border-black/5 dark:border-white/5 shadow-sm border-l-4 border-l-emerald-500">
          <p className="text-[11px] font-bold text-gray-400 uppercase tracking-widest mb-1">
            Assignments & Habits
          </p>
          <h3 className="text-3xl font-extrabold text-[#092B2B] dark:text-white">
            {stats.totalAssignments}
          </h3>
          <p className="text-xs text-gray-500 mt-1">Tracked across platform</p>
        </div>
      </div>

      {feedback && (
        <div className="mb-6 px-4 py-3 rounded-xl bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 text-emerald-800 dark:text-emerald-300 text-sm font-semibold">
          {feedback}
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-gray-200 dark:border-white/10 pb-3 mb-6">
        <button
          onClick={() => setActiveTab('approvals')}
          className={`px-4 py-2 rounded-xl text-sm font-bold transition-all flex items-center gap-2 ${
            activeTab === 'approvals'
              ? 'bg-[#092B2B] text-white'
              : 'bg-white dark:bg-black/40 text-gray-600 dark:text-gray-300 hover:bg-gray-100'
          }`}
        >
          Teacher Approvals
          {pendingTeachers.length > 0 && (
            <span className="px-2 py-0.5 text-xs rounded-full bg-amber-400 text-[#092B2B] font-extrabold">
              {pendingTeachers.length}
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab('users')}
          className={`px-4 py-2 rounded-xl text-sm font-bold transition-all ${
            activeTab === 'users'
              ? 'bg-[#092B2B] text-white'
              : 'bg-white dark:bg-black/40 text-gray-600 dark:text-gray-300 hover:bg-gray-100'
          }`}
        >
          Users ({users.length})
        </button>

        <button
          onClick={() => setActiveTab('classes')}
          className={`px-4 py-2 rounded-xl text-sm font-bold transition-all ${
            activeTab === 'classes'
              ? 'bg-[#092B2B] text-white'
              : 'bg-white dark:bg-black/40 text-gray-600 dark:text-gray-300 hover:bg-gray-100'
          }`}
        >
          Classrooms ({classes.length})
        </button>

        <button
          onClick={() => setActiveTab('assignments')}
          className={`px-4 py-2 rounded-xl text-sm font-bold transition-all ${
            activeTab === 'assignments'
              ? 'bg-[#092B2B] text-white'
              : 'bg-white dark:bg-black/40 text-gray-600 dark:text-gray-300 hover:bg-gray-100'
          }`}
        >
          Assignments ({assignments.length})
        </button>

        <button
          onClick={() => setActiveTab('catalog')}
          className={`px-4 py-2 rounded-xl text-sm font-bold transition-all ${
            activeTab === 'catalog'
              ? 'bg-[#092B2B] text-white'
              : 'bg-white dark:bg-black/40 text-gray-600 dark:text-gray-300 hover:bg-gray-100'
          }`}
        >
          Task Catalog ({taskCatalog.length})
        </button>

        <button
          onClick={() => setActiveTab('support')}
          className={`px-4 py-2 rounded-xl text-sm font-bold transition-all ${
            activeTab === 'support'
              ? 'bg-[#092B2B] text-white'
              : 'bg-white dark:bg-black/40 text-gray-600 dark:text-gray-300 hover:bg-gray-100'
          }`}
        >
          Support ({supportMessages.filter((m) => m.status === 'open').length})
        </button>

        <button
          onClick={() => setActiveTab('analytics')}
          className={`px-4 py-2 rounded-xl text-sm font-bold transition-all ${
            activeTab === 'analytics'
              ? 'bg-[#092B2B] text-white'
              : 'bg-white dark:bg-black/40 text-gray-600 dark:text-gray-300 hover:bg-gray-100'
          }`}
        >
          School Analytics
        </button>
      </div>

      {/* Tab 1: Pending Teacher Approvals */}
      {activeTab === 'approvals' && (
        <div className="space-y-4">
          {pendingTeachers.length === 0 ? (
            <div className="bg-white dark:bg-black/40 p-10 rounded-2xl border border-dashed border-gray-200 dark:border-white/10 text-center">
              <p className="font-bold text-gray-900 dark:text-white mb-1">
                No pending teacher approvals
              </p>
              <p className="text-sm text-gray-500">
                All registered teacher accounts have been reviewed.
              </p>
            </div>
          ) : (
            pendingTeachers.map((t) => (
              <div
                key={t.id}
                className="bg-white dark:bg-black/40 p-5 rounded-2xl border border-black/5 dark:border-white/10 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-lg text-[#092B2B] dark:text-white">
                      {t.name}
                    </h3>
                    <span className="text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800">
                      Pending Approval
                    </span>
                    <span
                      className={`text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full ${
                        t.isEmailVerified
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-gray-100 text-gray-600'
                      }`}
                    >
                      {t.isEmailVerified ? 'Email Verified' : 'Email Unverified'}
                    </span>
                  </div>
                  <p className="text-sm text-gray-500 mt-0.5">{t.email}</p>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    disabled={isPending}
                    onClick={() => handleApprove(t.id, true)}
                    className="px-5 py-2.5 bg-[#0a6c4c] hover:bg-[#08553b] disabled:opacity-50 text-white font-bold text-sm rounded-xl transition-all"
                  >
                    {isPending ? 'Updating...' : '✓ Approve Teacher'}
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Tab 2: All Users */}
      {activeTab === 'users' && (
        <div className="bg-white dark:bg-black/40 rounded-2xl border border-black/5 dark:border-white/10 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-gray-100 dark:border-white/10 flex flex-col sm:flex-row gap-3 justify-between">
            <input
              type="text"
              placeholder="Search name or email..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="px-4 py-2 rounded-xl bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 text-sm outline-none w-full sm:w-72"
            />
            <div className="flex gap-2">
              {(['all', 'teacher', 'student', 'admin'] as const).map((r) => (
                <button
                  key={r}
                  onClick={() => setRoleFilter(r)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize ${
                    roleFilter === r
                      ? 'bg-[#092B2B] text-white'
                      : 'bg-gray-100 dark:bg-white/5 text-gray-600 dark:text-gray-300'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 dark:bg-white/5 text-[11px] uppercase text-gray-500 font-bold">
                <tr>
                  <th className="px-5 py-3">User</th>
                  <th className="px-5 py-3">Role</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-white/5">
                {filteredUsers.map((u) => (
                  <tr key={u.id}>
                    <td className="px-5 py-3.5">
                      <p className="font-bold text-gray-900 dark:text-white">{u.name}</p>
                      <p className="text-xs text-gray-500">{u.email}</p>
                    </td>
                    <td className="px-5 py-3.5 capitalize font-semibold">{u.role}</td>
                    <td className="px-5 py-3.5">
                      <div className="flex flex-wrap gap-1.5">
                        <span
                          className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                            u.isActive
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-red-100 text-red-700'
                          }`}
                        >
                          {u.isActive ? 'Active' : 'Inactive'}
                        </span>
                        {u.role === 'teacher' && (
                          <span
                            className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                              u.isApproved
                                ? 'bg-blue-100 text-blue-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {u.isApproved ? 'Approved' : 'Pending'}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-right space-x-2">
                      {u.role === 'teacher' && (
                        <button
                          disabled={isPending}
                          onClick={() => handleApprove(u.id, !u.isApproved)}
                          className="px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                        >
                          {u.isApproved ? 'Revoke' : 'Approve'}
                        </button>
                      )}
                      {u.role !== 'admin' && (
                        <button
                          disabled={isPending}
                          onClick={() => handleToggleActive(u.id, !u.isActive)}
                          className="px-3 py-1.5 rounded-lg text-xs font-bold bg-gray-100 text-gray-700 hover:bg-gray-200"
                        >
                          {u.isActive ? 'Deactivate' : 'Activate'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 3: Classrooms */}
      {activeTab === 'classes' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {classes.map((c) => (
            <div
              key={c.id}
              className="bg-white dark:bg-black/40 p-5 rounded-2xl border border-black/5 dark:border-white/10 shadow-sm flex flex-col justify-between"
            >
              <div>
                <div className="flex justify-between items-center mb-2">
                  <span className="font-mono text-xs font-bold bg-[#bdf3df] text-[#092B2B] px-2.5 py-1 rounded-lg">
                    {c.classCode}
                  </span>
                  <span className="text-xs font-bold text-gray-400">
                    {c.studentCount} Students
                  </span>
                </div>
                <h3 className="font-bold text-lg text-[#092B2B] dark:text-white">
                  {c.name}
                </h3>
                <p className="text-xs text-gray-500 mt-1">
                  Teacher: {c.teacher?.name || 'Unassigned'}
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-gray-100 dark:border-white/5 flex justify-between items-center">
                <span className="text-xs text-gray-400">
                  {Array.isArray(c.scheduleDays) && c.scheduleDays.length > 0
                    ? `${c.scheduleDays.join(', ')}${c.scheduleTime ? ` • ${c.scheduleTime}` : ''}`
                    : 'Schedule not set'}
                </span>
                <div className="flex items-center gap-3">
                  <a
                    href={`/api/reports/class/${c.id}/pdf`}
                    download
                    className="text-xs font-bold text-[#092B2B] dark:text-emerald-400 hover:underline"
                    title="Download Whole-Class Report Card PDF"
                  >
                    Report PDF
                  </a>
                  <button
                    disabled={isPending}
                    onClick={() => handleToggleClass(c.id, !c.isActive)}
                    className="text-xs font-bold text-gray-500 hover:text-gray-800"
                  >
                    {c.isActive ? 'Archive' : 'Reopen'}
                  </button>
                  <Link
                    href={`/teacher/class/${c.id}`}
                    className="text-xs font-bold text-[#0a6c4c] hover:underline"
                  >
                    Open →
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Tab 4: Assignments */}
      {activeTab === 'assignments' && (
        <div className="bg-white dark:bg-black/40 rounded-2xl border border-black/5 dark:border-white/10 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-gray-100 dark:border-white/10 flex flex-wrap gap-2 justify-between items-center">
            <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">
              Filter by Scope
            </span>
            <div className="flex gap-2">
              {([
                { key: 'all', label: 'All' },
                { key: 'class', label: 'Class Assignments' },
                { key: 'personal', label: 'Personal Habits' },
              ] as const).map((opt) => (
                <button
                  key={opt.key}
                  onClick={() => setAssignmentScopeFilter(opt.key)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
                    assignmentScopeFilter === opt.key
                      ? 'bg-[#092B2B] text-white'
                      : 'bg-gray-100 dark:bg-white/5 text-gray-600 dark:text-gray-300'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 dark:bg-white/5 text-[11px] uppercase text-gray-500 font-bold">
                <tr>
                  <th className="px-5 py-3">Title</th>
                  <th className="px-5 py-3">Scope / Class</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Creator</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-white/5">
                {filteredAssignments.map((a) => (
                  <tr key={a.id}>
                    <td className="px-5 py-3.5">
                      <p className="font-bold text-gray-900 dark:text-white">{a.title}</p>
                      <p className="text-[11px] text-gray-400 capitalize">{a.type}</p>
                    </td>
                    <td className="px-5 py-3.5 text-gray-600 dark:text-gray-300">
                      {a.class?.name || 'Personal Habit'}
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                          a.isActive !== false
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-gray-100 text-gray-600'
                        }`}
                      >
                        {a.isActive !== false ? 'Active' : 'Archived'}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-gray-500">
                      {a.creator?.name || 'User'}
                    </td>
                    <td className="px-5 py-3.5 text-right space-x-2">
                      <button
                        disabled={isPending}
                        onClick={() => handleToggleAssignment(a.id, a.isActive === false)}
                        className="px-3 py-1.5 rounded-lg text-xs font-bold bg-amber-50 text-amber-800 hover:bg-amber-100"
                      >
                        {a.isActive !== false ? 'Archive' : 'Restore'}
                      </button>
                      <button
                        disabled={isPending}
                        onClick={() => handleDeleteAssignment(a.id, a.title)}
                        className="px-3 py-1.5 rounded-lg text-xs font-bold bg-red-50 text-red-700 hover:bg-red-100"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab: Task Catalog */}
      {activeTab === 'catalog' && (
        <TaskCatalogTab
          initialCategories={taskCatalog}
          onFeedback={(msg) => setFeedback(msg)}
        />
      )}

      {/* Tab 5: Advanced School Analytics */}
      {activeTab === 'analytics' && (
        <div className="space-y-6">
          {/* School-wide KPIs */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white dark:bg-black/40 p-5 rounded-2xl border border-black/5 dark:border-white/5 shadow-sm">
              <p className="text-[11px] font-bold text-gray-400 uppercase tracking-widest mb-1">
                School Attendance Rate
              </p>
              <h3 className="text-3xl font-extrabold text-[#0a6c4c]">
                {analytics?.summary?.overallAttendanceRate ?? 0}%
              </h3>
              <p className="text-xs text-gray-500 mt-1">
                {analytics?.summary?.totalAttendanceRecords ?? 0} total records ({analytics?.summary?.absentCount ?? 0} absent)
              </p>
            </div>

            <div className="bg-white dark:bg-black/40 p-5 rounded-2xl border border-black/5 dark:border-white/5 shadow-sm">
              <p className="text-[11px] font-bold text-gray-400 uppercase tracking-widest mb-1">
                Average Quiz Score
              </p>
              <h3 className="text-3xl font-extrabold text-[#092B2B] dark:text-white">
                {analytics?.summary?.quizAverageScore ?? 0}%
              </h3>
              <p className="text-xs text-gray-500 mt-1">
                Across {analytics?.summary?.totalQuizAttempts ?? 0} quiz attempt(s)
              </p>
            </div>

            <div className="bg-white dark:bg-black/40 p-5 rounded-2xl border border-black/5 dark:border-white/5 shadow-sm">
              <p className="text-[11px] font-bold text-gray-400 uppercase tracking-widest mb-1">
                Total Submissions
              </p>
              <h3 className="text-3xl font-extrabold text-[#092B2B] dark:text-white">
                {analytics?.summary?.totalSubmissions ?? 0}
              </h3>
              <p className="text-xs text-gray-500 mt-1">
                Across {analytics?.summary?.totalAssignments ?? 0} assignments & habits
              </p>
            </div>

            <div className="bg-white dark:bg-black/40 p-5 rounded-2xl border border-black/5 dark:border-white/5 shadow-sm">
              <p className="text-[11px] font-bold text-gray-400 uppercase tracking-widest mb-1">
                Late / Excused
              </p>
              <h3 className="text-3xl font-extrabold text-amber-600">
                {(analytics?.summary?.lateCount ?? 0) + (analytics?.summary?.excusedCount ?? 0)}
              </h3>
              <p className="text-xs text-gray-500 mt-1">
                {analytics?.summary?.lateCount ?? 0} late · {analytics?.summary?.excusedCount ?? 0} excused
              </p>
            </div>
          </div>

          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white dark:bg-black/40 p-6 rounded-2xl border border-black/5 dark:border-white/5 shadow-sm">
              <h3 className="text-lg font-bold text-[#092B2B] dark:text-white mb-1">
                Attendance Trend (Last 14 Recorded Days)
              </h3>
              <p className="text-xs text-gray-500 mb-4">Daily present vs absent vs late counts</p>
              {analytics?.attendanceTrend?.length > 0 ? (
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={analytics.attendanceTrend}>
                      <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                      <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Legend />
                      <Bar dataKey="present" name="Present" fill="#0a6c4c" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="late" name="Late" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="absent" name="Absent" fill="#ef4444" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <p className="text-sm text-gray-500 py-12 text-center">No attendance records yet.</p>
              )}
            </div>

            <div className="bg-white dark:bg-black/40 p-6 rounded-2xl border border-black/5 dark:border-white/5 shadow-sm">
              <h3 className="text-lg font-bold text-[#092B2B] dark:text-white mb-1">
                Grade & Quiz Score Distribution
              </h3>
              <p className="text-xs text-gray-500 mb-4">Performance bands across graded work & quizzes</p>
              {analytics?.gradeDistribution?.some((d: any) => d.count > 0) ? (
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={analytics.gradeDistribution}>
                      <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                      <XAxis dataKey="band" tick={{ fontSize: 11 }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Bar dataKey="count" name="Students / Attempts" fill="#092B2B" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <p className="text-sm text-gray-500 py-12 text-center">No graded quiz or assignment scores yet.</p>
              )}
            </div>
          </div>

          {/* Classroom Metrics Table */}
          <div className="bg-white dark:bg-black/40 rounded-2xl border border-black/5 dark:border-white/5 shadow-sm overflow-x-auto">
            <div className="p-5 border-b border-black/5 dark:border-white/5">
              <h3 className="text-lg font-bold text-[#092B2B] dark:text-white">
                Classroom Performance Breakdown
              </h3>
            </div>
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 dark:bg-white/5 text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-5 py-3">Classroom</th>
                  <th className="px-5 py-3">Enrolled</th>
                  <th className="px-5 py-3">Attendance Rate</th>
                  <th className="px-5 py-3">Submissions</th>
                  <th className="px-5 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-white/5">
                {(analytics?.classroomMetrics || []).map((cm: any) => (
                  <tr key={cm.id}>
                    <td className="px-5 py-3.5 font-bold text-[#092B2B] dark:text-white">
                      {cm.name}{' '}
                      <span className="text-xs font-mono text-gray-400 ml-1">({cm.classCode})</span>
                    </td>
                    <td className="px-5 py-3.5">{cm.enrolledCount}</td>
                    <td className="px-5 py-3.5 font-bold text-[#0a6c4c]">
                      {cm.attendanceCount > 0 ? `${cm.attendanceRate}%` : '—'}
                    </td>
                    <td className="px-5 py-3.5">{cm.submissionCount}</td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                          cm.isActive !== false
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-gray-100 text-gray-600'
                        }`}
                      >
                        {cm.isActive !== false ? 'Active' : 'Archived'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'support' && (
        <SupportInboxTab
          messages={supportMessages}
          onFeedback={(msg) => setFeedback(msg)}
        />
      )}
    </div>
  );
}
