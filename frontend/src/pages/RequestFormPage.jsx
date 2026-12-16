import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';
import { featureRequestsApi } from '../api/endpoints.js';
import useApi from '../hooks/useApi.js';
import Field from '../components/Field.jsx';
import Spinner from '../components/Spinner.jsx';
import ErrorState from '../components/ErrorState.jsx';
import { useToast } from '../components/Toast.jsx';
import { canEditRequest } from '../utils/permissions.js';

export default function RequestFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const { user } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();

  const [draftTitle, setDraftTitle] = useState(null);
  const [draftDescription, setDraftDescription] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const existingQuery = useApi(
    (signal) => (isEdit ? featureRequestsApi.get(id, signal) : Promise.resolve({ data: null })),
    [id, isEdit],
  );

  const title = draftTitle ?? (isEdit ? existingQuery.data?.title || '' : '');
  const description = draftDescription ?? (isEdit ? existingQuery.data?.description || '' : '');

  if (isEdit && existingQuery.loading) {
    return <Spinner label="Loading feature request…" />;
  }

  if (isEdit && existingQuery.error) {
    return (
      <ErrorState
        error={existingQuery.error}
        onRetry={existingQuery.reload}
        backTo="/requests"
        backLabel="Back to requests"
      />
    );
  }

  const existing = existingQuery.data;
  if (isEdit && existing && !canEditRequest(existing, user)) {
    return (
      <div className="card empty narrow">
        <h2>Cannot Edit Request</h2>
        <p className="muted">
          Only the creator can edit a feature request while its status is <strong>PENDING</strong>.
        </p>
        <div className="actions center" style={{ marginTop: '1rem' }}>
          <Link to={`/requests/${id}`} className="btn btn-primary">
            View Request
          </Link>
          <Link to="/requests" className="btn btn-ghost">
            Back to List
          </Link>
        </div>
      </div>
    );
  }

  function validate() {
    const errors = {};
    const cleanTitle = title.trim().replace(/\s+/g, ' ');
    const cleanDescription = description.trim();

    if (!cleanTitle) {
      errors.title = 'Title is required';
    } else if (cleanTitle.length < 3 || cleanTitle.length > 150) {
      errors.title = 'Title must be between 3 and 150 characters';
    }

    if (!cleanDescription) {
      errors.description = 'Description is required';
    } else if (cleanDescription.length < 5 || cleanDescription.length > 2000) {
      errors.description = 'Description must be between 5 and 2000 characters';
    }

    return errors;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (submitting) return;

    const clientErrors = validate();
    if (Object.keys(clientErrors).length > 0) {
      setFieldErrors(clientErrors);
      setFormError('');
      return;
    }

    setSubmitting(true);
    setFieldErrors({});
    setFormError('');

    const payload = {
      title: title.trim(),
      description: description.trim(),
    };

    try {
      const res = isEdit
        ? await featureRequestsApi.update(id, payload)
        : await featureRequestsApi.create(payload);

      toast.show(
        isEdit ? 'Feature request updated.' : 'Feature request submitted!',
        'success',
      );
      navigate(`/requests/${res.data.id}`, { replace: true });
    } catch (err) {
      const serverFields = err?.fieldErrors?.() || {};
      const nextFields = { ...serverFields };
      if (err?.status === 409 && !nextFields.title) {
        nextFields.title = err.message;
      }
      setFieldErrors(nextFields);
      setFormError(err?.message || 'Could not save feature request');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="narrow">
      <div className="page-head">
        <div>
          <h1>{isEdit ? 'Edit Feature Request' : 'Submit Feature Request'}</h1>
          <p className="page-subtitle">
            {isEdit
              ? `Editing ${existing?.requestNo || ''}. Duplicate titles are not allowed.`
              : 'Describe the feature you need. New requests start as PENDING and PUBLIC.'}
          </p>
        </div>
        <Link to={isEdit ? `/requests/${id}` : '/requests'} className="btn btn-ghost">
          Cancel
        </Link>
      </div>

      <section className="card">
        {formError ? (
          <div className="alert alert-error" role="alert">
            {formError}
          </div>
        ) : null}

        <form onSubmit={handleSubmit} noValidate>
          <Field
            label="Title"
            htmlFor="req-title"
            error={fieldErrors.title}
            hint="3 to 150 characters. Must be unique across all requests."
            counter={`${title.trim().length}/150`}
          >
            <input
              id="req-title"
              type="text"
              maxLength={150}
              value={title}
              onChange={(e) => {
                setDraftTitle(e.target.value);
                if (fieldErrors.title) setFieldErrors((p) => ({ ...p, title: '' }));
              }}
              placeholder="e.g. Export dashboard report to CSV"
              disabled={submitting}
            />
          </Field>

          <Field
            label="Description"
            htmlFor="req-description"
            error={fieldErrors.description}
            hint="5 to 2000 characters. Include problem context and expected behavior."
            counter={`${description.trim().length}/2000`}
          >
            <textarea
              id="req-description"
              rows={7}
              maxLength={2000}
              value={description}
              onChange={(e) => {
                setDraftDescription(e.target.value);
                if (fieldErrors.description) setFieldErrors((p) => ({ ...p, description: '' }));
              }}
              placeholder="Explain why this feature matters and how users would interact with it…"
              disabled={submitting}
            />
          </Field>

          <div className="form-actions">
            <Link to={isEdit ? `/requests/${id}` : '/requests'} className="btn btn-ghost">
              Cancel
            </Link>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting
                ? isEdit
                  ? 'Saving changes…'
                  : 'Submitting…'
                : isEdit
                  ? 'Save Changes'
                  : 'Submit Request'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
