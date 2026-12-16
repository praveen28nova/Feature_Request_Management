import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';
import { featureRequestsApi } from '../api/endpoints.js';
import useApi from '../hooks/useApi.js';
import Spinner from '../components/Spinner.jsx';
import ErrorState from '../components/ErrorState.jsx';
import Modal from '../components/Modal.jsx';
import Field from '../components/Field.jsx';
import { StatusBadge, VisibilityBadge } from '../components/Badges.jsx';
import { useToast } from '../components/Toast.jsx';
import {
  FEATURE_STATUSES,
  VISIBILITIES,
  formatDateTime,
  formatStatus,
  formatVisibility,
  relativeTime,
} from '../utils/format.js';
import { canDeleteRequest, canEditRequest, canManageRequest } from '../utils/permissions.js';

export default function RequestDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();

  const { data: request, error, loading, reload, setData } = useApi(
    (signal) => featureRequestsApi.get(id, signal),
    [id],
  );

  const [selectedStatus, setSelectedStatus] = useState(null);
  const [selectedVisibility, setSelectedVisibility] = useState(null);
  const [busyAction, setBusyAction] = useState('');

  const [manageOpen, setManageOpen] = useState(false);
  const [manageStatus, setManageStatus] = useState('');
  const [manageVisibility, setManageVisibility] = useState('');
  const [manageRemarks, setManageRemarks] = useState('');
  const [manageError, setManageError] = useState('');

  const [deleteOpen, setDeleteOpen] = useState(false);

  const quickStatus = selectedStatus ?? request?.status ?? '';
  const quickVisibility = selectedVisibility ?? request?.visibility ?? '';

  if (loading) return <Spinner label="Loading feature request…" />;
  if (error) {
    return (
      <ErrorState
        error={error}
        onRetry={reload}
        backTo="/requests"
        backLabel="Back to requests"
      />
    );
  }

  const isAdmin = canManageRequest(user);
  const allowEdit = canEditRequest(request, user);
  const allowDelete = canDeleteRequest(request, user);

  function openManageModal() {
    setManageStatus(request.status);
    setManageVisibility(request.visibility);
    setManageRemarks(request.adminRemarks || '');
    setManageError('');
    setManageOpen(true);
  }

  async function handleQuickStatus(e) {
    e.preventDefault();
    if (!quickStatus || busyAction) return;
    setBusyAction('status');
    try {
      const res = await featureRequestsApi.updateStatus(id, { status: quickStatus });
      setData(res.data);
      setSelectedStatus(null);
      toast.show(`Status updated to ${formatStatus(res.data.status)}.`, 'success');
    } catch (err) {
      toast.show(err?.message || 'Failed to update status', 'error');
    } finally {
      setBusyAction('');
    }
  }

  async function handleQuickVisibility(e) {
    e.preventDefault();
    if (!quickVisibility || busyAction) return;
    setBusyAction('visibility');
    try {
      const res = await featureRequestsApi.updateVisibility(id, { visibility: quickVisibility });
      setData(res.data);
      setSelectedVisibility(null);
      toast.show(`Visibility updated to ${formatVisibility(res.data.visibility)}.`, 'success');
    } catch (err) {
      toast.show(err?.message || 'Failed to update visibility', 'error');
    } finally {
      setBusyAction('');
    }
  }

  async function handleManageSubmit(e) {
    e.preventDefault();
    if (busyAction) return;

    const trimmedRemarks = manageRemarks.trim();
    if (trimmedRemarks.length > 500) {
      setManageError('Admin remarks cannot exceed 500 characters');
      return;
    }
    if (!manageStatus && !manageVisibility && manageRemarks === null) {
      setManageError('Select at least one field to update.');
      return;
    }

    setBusyAction('manage');
    setManageError('');
    try {
      const res = await featureRequestsApi.manage(id, {
        status: manageStatus || null,
        visibility: manageVisibility || null,
        adminRemarks: trimmedRemarks,
      });
      setData(res.data);
      setSelectedStatus(null);
      setSelectedVisibility(null);
      setManageOpen(false);
      toast.show('Feature request updated by admin.', 'success');
    } catch (err) {
      const fields = err?.fieldErrors?.() || {};
      setManageError(fields.adminRemarks || err?.message || 'Failed to update feature request');
    } finally {
      setBusyAction('');
    }
  }

  async function handleDelete() {
    if (busyAction) return;
    setBusyAction('delete');
    try {
      await featureRequestsApi.remove(id);
      toast.show('Feature request deleted.', 'success');
      navigate('/requests', { replace: true });
    } catch (err) {
      toast.show(err?.message || 'Failed to delete feature request', 'error');
      setDeleteOpen(false);
    } finally {
      setBusyAction('');
    }
  }

  return (
    <div>
      <div className="page-head">
        <div>
          <div className="actions" style={{ marginBottom: '0.45rem' }}>
            <span className="badge mono">{request.requestNo}</span>
            <StatusBadge status={request.status} />
            <VisibilityBadge visibility={request.visibility} />
          </div>
          <h1>{request.title}</h1>
        </div>

        <div className="actions">
          <Link to="/requests" className="btn btn-ghost">
            ← Back
          </Link>
          {allowEdit ? (
            <Link to={`/requests/${id}/edit`} className="btn btn-primary">
              Edit Request
            </Link>
          ) : null}
          {isAdmin ? (
            <button type="button" className="btn btn-primary" onClick={openManageModal}>
              Manage Request
            </button>
          ) : null}
          {allowDelete ? (
            <button
              type="button"
              className="btn btn-danger"
              disabled={Boolean(busyAction)}
              onClick={() => setDeleteOpen(true)}
            >
              Delete
            </button>
          ) : null}
        </div>
      </div>

      <div className="grid-detail">
        <div>
          <section className="card">
            <h2>Description</h2>
            <p className="pre" style={{ marginBottom: 0 }}>
              {request.description}
            </p>

            {request.adminRemarks ? (
              <div className="remarks-box">
                <strong>Admin Remarks</strong>
                <p className="pre">{request.adminRemarks}</p>
              </div>
            ) : null}
          </section>

          {!allowEdit && user?.id === request.createdBy?.userId && request.status !== 'PENDING' ? (
            <div className="alert alert-info">
              This request is currently <strong>{formatStatus(request.status)}</strong>. Only{' '}
              <strong>PENDING</strong> requests can be edited or deleted by their creator.
            </div>
          ) : null}
        </div>

        <div>
          <section className="card">
            <h2>Details</h2>
            <dl className="facts">
              <dt>Request #</dt>
              <dd className="mono">{request.requestNo}</dd>

              <dt>Status</dt>
              <dd>
                <StatusBadge status={request.status} />
              </dd>

              <dt>Visibility</dt>
              <dd>
                <VisibilityBadge visibility={request.visibility} />
              </dd>

              <dt>Created By</dt>
              <dd>
                <div>{request.createdBy?.name || '—'}</div>
                {request.createdBy?.email ? (
                  <div className="small muted">{request.createdBy.email}</div>
                ) : null}
              </dd>

              <dt>Updated By</dt>
              <dd>
                <div>{request.updatedBy?.name || '—'}</div>
                {request.updatedBy?.email ? (
                  <div className="small muted">{request.updatedBy.email}</div>
                ) : null}
              </dd>

              <dt>Created At</dt>
              <dd>
                {formatDateTime(request.createdAt)}
                <div className="small muted">{relativeTime(request.createdAt)}</div>
              </dd>

              <dt>Updated At</dt>
              <dd>
                {formatDateTime(request.updatedAt)}
                <div className="small muted">{relativeTime(request.updatedAt)}</div>
              </dd>

              <dt>Version</dt>
              <dd className="mono">{request.version}</dd>
            </dl>
          </section>

          {isAdmin ? (
            <section className="card">
              <h2>Admin Controls</h2>

              <form onSubmit={handleQuickStatus} style={{ marginBottom: '1rem' }}>
                <Field label="Quick Status Update" htmlFor="admin-quick-status">
                  <div className="actions">
                    <select
                      id="admin-quick-status"
                      value={quickStatus}
                      onChange={(e) => setSelectedStatus(e.target.value)}
                      disabled={Boolean(busyAction)}
                      style={{ flex: 1 }}
                    >
                      {FEATURE_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {formatStatus(s)}
                        </option>
                      ))}
                    </select>
                    <button
                      type="submit"
                      className="btn btn-ghost btn-small"
                      disabled={Boolean(busyAction) || quickStatus === request.status}
                    >
                      {busyAction === 'status' ? 'Saving…' : 'Apply'}
                    </button>
                  </div>
                </Field>
              </form>

              <form onSubmit={handleQuickVisibility}>
                <Field label="Quick Visibility Update" htmlFor="admin-quick-visibility">
                  <div className="actions">
                    <select
                      id="admin-quick-visibility"
                      value={quickVisibility}
                      onChange={(e) => setSelectedVisibility(e.target.value)}
                      disabled={Boolean(busyAction)}
                      style={{ flex: 1 }}
                    >
                      {VISIBILITIES.map((v) => (
                        <option key={v} value={v}>
                          {formatVisibility(v)}
                        </option>
                      ))}
                    </select>
                    <button
                      type="submit"
                      className="btn btn-ghost btn-small"
                      disabled={Boolean(busyAction) || quickVisibility === request.visibility}
                    >
                      {busyAction === 'visibility' ? 'Saving…' : 'Apply'}
                    </button>
                  </div>
                </Field>
              </form>

              <button
                type="button"
                className="btn btn-primary btn-block"
                disabled={Boolean(busyAction)}
                onClick={openManageModal}
              >
                Update Status, Visibility & Remarks
              </button>
            </section>
          ) : null}
        </div>
      </div>

      {manageOpen ? (
        <Modal
          title="Manage Feature Request"
          onClose={() => !busyAction && setManageOpen(false)}
          footer={
            <>
              <button
                type="button"
                className="btn btn-ghost"
                disabled={Boolean(busyAction)}
                onClick={() => setManageOpen(false)}
              >
                Cancel
              </button>
              <button
                type="submit"
                form="manage-request-form"
                className="btn btn-primary"
                disabled={Boolean(busyAction)}
              >
                {busyAction === 'manage' ? 'Saving…' : 'Save Updates'}
              </button>
            </>
          }
        >
          {manageError ? (
            <div className="alert alert-error" role="alert">
              {manageError}
            </div>
          ) : null}

          <form id="manage-request-form" onSubmit={handleManageSubmit}>
            <Field label="Status" htmlFor="manage-status">
              <select
                id="manage-status"
                value={manageStatus}
                onChange={(e) => setManageStatus(e.target.value)}
                disabled={Boolean(busyAction)}
              >
                {FEATURE_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {formatStatus(s)}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Visibility" htmlFor="manage-visibility">
              <select
                id="manage-visibility"
                value={manageVisibility}
                onChange={(e) => setManageVisibility(e.target.value)}
                disabled={Boolean(busyAction)}
              >
                {VISIBILITIES.map((v) => (
                  <option key={v} value={v}>
                    {formatVisibility(v)}
                  </option>
                ))}
              </select>
            </Field>

            <Field
              label="Admin Remarks"
              htmlFor="manage-remarks"
              hint="Optional feedback visible to the submitter and on public cards (max 500 chars)."
              counter={`${manageRemarks.length}/500`}
            >
              <textarea
                id="manage-remarks"
                rows={4}
                maxLength={500}
                value={manageRemarks}
                onChange={(e) => setManageRemarks(e.target.value)}
                placeholder="Add implementation notes, reason for rejection, or target milestone…"
                disabled={Boolean(busyAction)}
              />
            </Field>
          </form>
        </Modal>
      ) : null}

      {deleteOpen ? (
        <Modal
          title="Delete Feature Request"
          onClose={() => !busyAction && setDeleteOpen(false)}
          footer={
            <>
              <button
                type="button"
                className="btn btn-ghost"
                disabled={Boolean(busyAction)}
                onClick={() => setDeleteOpen(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-danger"
                disabled={Boolean(busyAction)}
                onClick={handleDelete}
              >
                {busyAction === 'delete' ? 'Deleting…' : 'Confirm Delete'}
              </button>
            </>
          }
        >
          <p style={{ marginTop: 0 }}>
            Permanently delete <strong>{request.title}</strong> (<span className="mono">{request.requestNo}</span>)?
          </p>
          <p className="muted small" style={{ marginBottom: 0 }}>
            This cannot be undone.
          </p>
        </Modal>
      ) : null}
    </div>
  );
}
