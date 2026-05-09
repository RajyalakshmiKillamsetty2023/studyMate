import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate } from 'react-router-dom';
import { loginAPI } from '../api/auth';
import { useAuth } from '../context/AuthContext';
import { loginSchema } from '../utils/validationSchemas';
import AuthLayout from '../components/ui/AuthLayout';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';

const LoginPage = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(false);

  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (data) => {
    try {
      setLoading(true);
      setServerError('');
      const res = await loginAPI(data);
      login(res.data.token, res.data.user);
      navigate('/chat');
    } catch (err) {
      setServerError(err.response?.data?.message || 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      badge="✦ Welcome back"
      title="Log in to StudyMate"
      subtitle="Continue where you left off."
    >
      <form onSubmit={handleSubmit(onSubmit)} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }} noValidate>
        <Input label="Email Address" type="email" placeholder="you@example.com"
          error={errors.email?.message} {...register('email')} />

        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <Input label="Password" type="password" placeholder="Your password"
            error={errors.password?.message} {...register('password')} />
          <div style={{ textAlign: 'right' }}>
            <Link to="/forgot-password" style={{ fontSize: '13px', color: 'var(--text-secondary)', borderBottom: '1px solid var(--border)' }}>
              Forgot password?
            </Link>
          </div>
        </div>

        {serverError && (
          <div style={{ padding: '12px 14px', background: 'var(--error-bg)', border: '1px solid rgba(192,57,43,0.15)', borderRadius: 'var(--radius-sm)', fontSize: '13px', color: 'var(--error)' }}>
            {serverError}
          </div>
        )}

        <Button type="submit" loading={loading}>Log In</Button>

        <p style={{ textAlign: 'center', fontSize: '13px', color: 'var(--text-muted)' }}>
          Don't have an account?{' '}
          <Link to="/signup" style={{ color: 'var(--text-primary)', fontWeight: '500', borderBottom: '1px solid var(--border-strong)' }}>
            Sign up free
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
};

export default LoginPage;