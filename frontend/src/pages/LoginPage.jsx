import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';
import Field from '../components/Field.jsx';
import Spinner from '../components/Spinner.jsx';
import { useToast } from '../components/Toast.jsx';

export default function LoginPage() {
  const { user, loading, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();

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
    const target = location.state?.from || '/';
    return <Navigate to={target} replace />;
  }

  function validate() {
    const errors = {};
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      errors.email = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      errors.email = 'Email must be valid';
    }
    if (!password) {
      errors.password = 'Password is required';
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
      await login(email.trim(), password);
      toast.show('Signed in successfully.', 'success');
      const target = location.state?.from && location.state.from !== '/login' ? location.state.from : '/';
      navigate(target, { replace: true });
    } catch (err) {
      const serverFields = err?.fieldErrors?.() || {};
      if (Object.keys(serverFields).length > 0) {
        setFieldErrors(serverFields);
      }
      setFormError(err?.message || 'Unable to sign in');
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
            Sign in to submit and track feature requests.
          </p>
        </div>

        {formError ? (
          <div className="alert alert-error" role="alert">
            {formError}
          </div>
        ) : null}

        <form onSubmit={handleSubmit} noValidate>
          <Field label="Email" htmlFor="login-email" error={fieldErrors.email}>
            <input
              id="login-email"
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

          <Field label="Password" htmlFor="login-password" error={fieldErrors.password}>
            <input
              id="login-password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (fieldErrors.password) setFieldErrors((p) => ({ ...p, password: '' }));
              }}
              placeholder="Enter your password"
              disabled={submitting}
            />
          </Field>

          <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
            {submitting ? 'Signing in…' : 'Sign in'}
          </button>
        </form>

        <div className="auth-footer small muted">
          New here? <Link to="/register">Create a user account</Link>
        </div>
      </div>
    </div>
  );
}
