import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';
import Field from '../components/Field.jsx';
import Spinner from '../components/Spinner.jsx';
import { useToast } from '../components/Toast.jsx';

export default function RegisterPage() {
  const { user, loading, register } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (loading) {
    return (
      <div className="auth-page">
        <Spinner label="Checking session…" />
      </div>
    );
  }

  if (user) {
    return <Navigate to="/" replace />;
  }

  function validate() {
    const errors = {};
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();

    if (!trimmedName) {
      errors.name = 'Name is required';
    } else if (trimmedName.length < 2 || trimmedName.length > 100) {
      errors.name = 'Name must be between 2 and 100 characters';
    }

    if (!trimmedEmail) {
      errors.email = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      errors.email = 'Email must be valid';
    }

    if (!password) {
      errors.password = 'Password is required';
    } else if (password.length < 6 || password.length > 100) {
      errors.password = 'Password must be between 6 and 100 characters';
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

    try {
      await register(name.trim(), email.trim(), password);
      toast.show('Account created! Welcome to FeaturePulse.', 'success');
      navigate('/', { replace: true });
    } catch (err) {
      const serverFields = err?.fieldErrors?.() || {};
      const nextFields = { ...serverFields };
      if (err?.status === 409 && !nextFields.email) {
        nextFields.email = err.message;
      }
      setFieldErrors(nextFields);
      setFormError(err?.message || 'Registration failed');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-page">
      <div className="card auth-card">
        <div style={{ marginBottom: '1.1rem' }}>
          <div className="brand brand-lg">
            Feature<span>Pulse</span>
          </div>
          <p className="muted" style={{ margin: '0.35rem 0 0' }}>
            Create an account to submit and follow feature requests.
          </p>
        </div>

        {formError ? (
          <div className="alert alert-error" role="alert">
            {formError}
          </div>
        ) : null}

        <form onSubmit={handleSubmit} noValidate>
          <Field label="Full name" htmlFor="reg-name" error={fieldErrors.name} hint="2 to 100 characters">
            <input
              id="reg-name"
              type="text"
              autoComplete="name"
              maxLength={100}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (fieldErrors.name) setFieldErrors((p) => ({ ...p, name: '' }));
              }}
              placeholder="Jane Doe"
              disabled={submitting}
            />
          </Field>

          <Field label="Email" htmlFor="reg-email" error={fieldErrors.email}>
            <input
              id="reg-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: '' }));
              }}
              placeholder="you@example.com"
              disabled={submitting}
            />
          </Field>

          <Field
            label="Password"
            htmlFor="reg-password"
            error={fieldErrors.password}
            hint="At least 6 characters"
          >
            <input
              id="reg-password"
              type="password"
              autoComplete="new-password"
              maxLength={100}
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (fieldErrors.password) setFieldErrors((p) => ({ ...p, password: '' }));
              }}
              placeholder="Create a password"
              disabled={submitting}
            />
          </Field>

          <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
            {submitting ? 'Creating account…' : 'Create account'}
          </button>
        </form>

        <div className="auth-footer small muted">
          Already have an account? <Link to="/login">Sign in</Link>
        </div>
      </div>
    </div>
  );
}
