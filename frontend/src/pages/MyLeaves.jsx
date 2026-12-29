import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { meApi } from '../api/meApi';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Card } from '../components/common/Card';
import { Button } from '../components/common/Button';
import { Input } from '../components/common/Input';
import { Select } from '../components/common/Select';
import { Badge } from '../components/common/Badge';
import { Modal } from '../components/common/Modal';
import { Table } from '../components/common/Table';
import { Pagination } from '../components/common/Pagination';
import { SkeletonLoader } from '../components/common/SkeletonLoader';
import { EmptyState } from '../components/common/EmptyState';
import { CalendarDays, Plus, Link2Off } from 'lucide-react';

const LEAVE_TYPES = [
  { value: 'CASUAL', label: 'Casual Leave' },
  { value: 'SICK', label: 'Sick Leave' },
  { value: 'EMERGENCY', label: 'Emergency Leave' },
  { value: 'ANNUAL', label: 'Annual Paid Leave' },
  { value: 'OTHER', label: 'Other' },
];

export const MyLeaves = () => {
  const [leaves, setLeaves] = useState([]);
  const [linked, setLinked] = useState(true);
  const [profileEmployee, setProfileEmployee] = useState(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [applyModalOpen, setApplyModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    leave_type: 'CASUAL',
    start_date: new Date().toISOString().split('T')[0],
    end_date: new Date().toISOString().split('T')[0],
    number_of_days: 1,
    reason: '',
  });
  const [applyLoading, setApplyLoading] = useState(false);

  const { user, isAdmin } = useAuth();
  const toast = useToast();

  const fetchMyProfile = useCallback(async () => {
    try {
      const res = await meApi.getProfile();
      if (res.success && res.data) {
        setLinked(res.data.linked);
        setProfileEmployee(res.data.employee || null);
      }
    } catch (err) {
      // handled alongside leaves fetch
    }
  }, []);

  const fetchMyLeaves = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const res = await meApi.getLeaves({
        page,
        page_size: 15,
        status_filter: statusFilter || undefined,
      });
      if (res.success && res.data) {
        setLinked(res.data.linked);
        setLeaves(res.data.items || []);
        setTotal(res.data.total || 0);
        setTotalPages(res.data.total_pages || 1);
      }
    } catch (err) {
      const msg =
        err.response?.status === 404
          ? 'Self-service leave API is not yet available on the server. Please deploy the latest backend update.'
          : err.response?.data?.message || err.response?.data?.detail || 'Failed to load your leave history';
      setLoadError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter, toast]);

  useEffect(() => {
    fetchMyProfile();
  }, [fetchMyProfile]);

  useEffect(() => {
    fetchMyLeaves();
  }, [fetchMyLeaves]);

  const employeeDisplayLabel = profileEmployee
    ? `${profileEmployee.full_name} (${profileEmployee.employee_id})${
        profileEmployee.department_name ? ` - ${profileEmployee.department_name}` : ''
      }`
    : user?.linked_employee_name
    ? `${user.linked_employee_name}${user.linked_employee_code ? ` (${user.linked_employee_code})` : ''}`
    : user?.full_name || 'Your Account';

  const handleDateChange = (field, value) => {
    const updated = { ...formData, [field]: value };
    if (updated.start_date && updated.end_date) {
      const d1 = new Date(updated.start_date);
      const d2 = new Date(updated.end_date);
      if (d2 >= d1) {
        const diffDays = Math.ceil(Math.abs(d2 - d1) / (1000 * 60 * 60 * 24)) + 1;
        updated.number_of_days = diffDays;
      }
    }
    setFormData(updated);
  };

  const handleApplySubmit = async (e) => {
    e.preventDefault();
    if (!formData.reason.trim()) {
      toast.error('Please enter a reason for your leave request');
      return;
    }

    setApplyLoading(true);
    try {
      await meApi.applyLeave({
        leave_type: formData.leave_type,
        start_date: formData.start_date,
        end_date: formData.end_date,
        number_of_days: Number(formData.number_of_days),
        reason: formData.reason.trim(),
      });
      toast.success('Leave request submitted successfully');
      setApplyModalOpen(false);
      setFormData({
        leave_type: 'CASUAL',
        start_date: new Date().toISOString().split('T')[0],
        end_date: new Date().toISOString().split('T')[0],
        number_of_days: 1,
        reason: '',
      });
      setPage(1);
      fetchMyLeaves();
    } catch (err) {
      toast.error(err.response?.data?.message || err.response?.data?.detail || 'Failed to submit leave request');
    } finally {
      setApplyLoading(false);
    }
  };

  const tabs = [
    { label: 'All Requests', value: '' },
    { label: 'Pending', value: 'PENDING' },
    { label: 'Approved', value: 'APPROVED' },
    { label: 'Rejected', value: 'REJECTED' },
  ];

  if (!loading && loadError) {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            My Leaves
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Submit leave requests and track approval status
          </p>
        </div>
        <Card>
          <div className="py-10 text-center space-y-3">
            <p className="text-sm font-medium text-rose-700 dark:text-rose-300">{loadError}</p>
            <Button variant="outline" size="sm" onClick={() => { fetchMyProfile(); fetchMyLeaves(); }}>
              Retry
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  if (!loading && !linked) {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            My Leaves
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Submit leave requests and track approval status
          </p>
        </div>

        <Card>
          <div className="py-12 px-4 flex flex-col items-center text-center max-w-md mx-auto">
            <div className="w-14 h-14 rounded-2xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 flex items-center justify-center mb-4">
              <Link2Off className="w-7 h-7 text-amber-600 dark:text-amber-400" strokeWidth={1.75} aria-hidden="true" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">
              No Employee Record Linked
            </h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-2">
              Your login account is not linked to an employee profile yet, so leave requests cannot be submitted.
              {isAdmin
                ? ' Link your account to an employee record in User Accounts to apply for leave.'
                : ' Please ask an Administrator to link your account to your employee record.'}
            </p>
            {isAdmin && (
              <Link to="/users" className="mt-5">
                <Button variant="primary" size="md">
                  Go to User Accounts
                </Button>
              </Link>
            )}
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            My Leaves
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Apply for leave and track your personal leave history
          </p>
        </div>

        {linked && (
          <Button
            variant="primary"
            size="md"
            icon={Plus}
            onClick={() => setApplyModalOpen(true)}
          >
            Apply Leave
          </Button>
        )}
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800">
        {tabs.map((tab) => (
          <button
            key={tab.value}
            type="button"
            onClick={() => {
              setStatusFilter(tab.value);
              setPage(1);
            }}
            className={`px-4 py-2.5 text-xs font-semibold border-b-2 transition-all cursor-pointer ${
              statusFilter === tab.value
                ? 'border-blue-600 text-blue-600 dark:border-blue-400 dark:text-blue-400'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <Card bodyClassName="p-0">
        {loading ? (
          <SkeletonLoader rows={5} type="table" />
        ) : leaves.length === 0 ? (
          <EmptyState
            icon={CalendarDays}
            title="No leave requests yet"
            description="Submit a leave request whenever you need time off."
            actionLabel="Apply Leave"
            onAction={() => setApplyModalOpen(true)}
          />
        ) : (
          <div>
            <Table headers={['Leave Type', 'Date Range', 'Days', 'Reason', 'Status', 'Remarks']}>
              {leaves.map((leave) => (
                <tr key={leave.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors">
                  <td className="py-3.5 px-4 pl-6">
                    <Badge variant={leave.leave_type} size="sm">
                      {leave.leave_type}
                    </Badge>
                  </td>
                  <td className="py-3.5 px-4 text-xs font-mono text-slate-600 dark:text-slate-300">
                    {leave.start_date} to {leave.end_date}
                  </td>
                  <td className="py-3.5 px-4 text-xs font-bold text-slate-800 dark:text-slate-200">
                    {leave.number_of_days} {leave.number_of_days === 1 ? 'day' : 'days'}
                  </td>
                  <td className="py-3.5 px-4 text-xs text-slate-600 dark:text-slate-400 max-w-xs truncate">
                    {leave.reason}
                  </td>
                  <td className="py-3.5 px-4">
                    <Badge variant={leave.status} size="sm" dot>
                      {leave.status}
                    </Badge>
                  </td>
                  <td className="py-3.5 px-4 pr-6 text-xs text-slate-500">
                    {leave.status === 'APPROVED'
                      ? `Approved by ${leave.approver_name || 'Manager'}`
                      : leave.status === 'REJECTED'
                      ? leave.rejection_reason || 'Rejected'
                      : 'Pending review'}
                  </td>
                </tr>
              ))}
            </Table>

            <Pagination
              currentPage={page}
              totalPages={totalPages}
              totalItems={total}
              pageSize={15}
              onPageChange={setPage}
            />
          </div>
        )}
      </Card>

      {/* Self-service Apply Leave Modal — Employee dropdown defaulted & locked solely to current user */}
      <Modal
        isOpen={applyModalOpen}
        onClose={() => setApplyModalOpen(false)}
        maxWidth="max-w-lg"
        title="Submit Leave Request"
        subtitle="Your request is automatically linked to your employee profile"
      >
        <form onSubmit={handleApplySubmit} className="space-y-4">
          <Select
            label="Employee"
            required
            disabled
            value={profileEmployee?.id || user?.linked_employee_id || 'self'}
            onChange={() => {}}
            options={[
              {
                value: profileEmployee?.id || user?.linked_employee_id || 'self',
                label: employeeDisplayLabel,
              },
            ]}
            helperText="Automatically set to your linked employee profile."
          />

          <Select
            label="Leave Type"
            required
            value={formData.leave_type}
            onChange={(e) => setFormData({ ...formData, leave_type: e.target.value })}
            options={LEAVE_TYPES}
          />

          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Start Date"
              type="date"
              required
              value={formData.start_date}
              onChange={(e) => handleDateChange('start_date', e.target.value)}
            />
            <Input
              label="End Date"
              type="date"
              required
              value={formData.end_date}
              onChange={(e) => handleDateChange('end_date', e.target.value)}
            />
          </div>

          <Input
            label="Total Days"
            type="number"
            step="0.5"
            min="0.5"
            required
            value={formData.number_of_days}
            onChange={(e) => setFormData({ ...formData, number_of_days: e.target.value })}
          />

          <Input
            label="Reason for Leave"
            required
            placeholder="e.g. Personal leave / Medical appointment"
            value={formData.reason}
            onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
          />

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
            <Button
              variant="outline"
              size="md"
              onClick={() => setApplyModalOpen(false)}
              disabled={applyLoading}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="md"
              loading={applyLoading}
            >
              Submit Application
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
