import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link } from 'react-router-dom';
import { forgotPasswordAPI } from '../api/auth';
import { forgotPasswordSchema } from '../utils/validationSchemas';
import AuthLayout from '../components/ui/AuthLayout';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';

const ForgotPasswordPage = () => {
  const [serverMessage, setServerMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(forgotPasswordSchema),
  });

  const onSubmit = async (data) => {
    try {
      setLoading(true);
      const res = await forgotPasswordAPI(data);
      setServerMessage(res.data.message);
    } catch (err) {
      setServerMessage(err.response?.data?.message || 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      badge="✦ Account recovery"
      title="Reset your password"
      subtitle="Enter your email and we'll send you a secure reset link valid for 15 minutes."
    >
      <form onSubmit={handleSubmit(onSubmit)} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }} noValidate>
        <Input label="Email Address" type="email" placeholder="you@example.com"
          error={errors.email?.message} {...register('email')} />

        {serverMessage && (
          <div style={{ padding: '12px 14px', background: 'var(--success-bg)', border: '1px solid rgba(26,122,74,0.15)', borderRadius: 'var(--radius-sm)', fontSize: '13px', color: 'var(--success)' }}>
            {serverMessage}
          </div>
        )}

        <Button type="submit" loading={loading}>Send Reset Link</Button>

        <p style={{ textAlign: 'center', fontSize: '13px', color: 'var(--text-muted)' }}>
          <Link to="/login" style={{ color: 'var(--text-primary)', fontWeight: '500', borderBottom: '1px solid var(--border-strong)' }}>
            ← Back to login
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
};

export default ForgotPasswordPage;