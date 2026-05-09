import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate } from 'react-router-dom';
import { signupAPI } from '../api/auth';
import { useAuth } from '../context/AuthContext';
import { signupSchema } from '../utils/validationSchemas';
import AuthLayout from '../components/ui/AuthLayout';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';

const SignupPage = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(false);

  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(signupSchema),
  });

  const onSubmit = async (data) => {
    try {
      setLoading(true);
      setServerError('');
      const res = await signupAPI({ name: data.name, email: data.email, password: data.password });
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
      badge="✦ Free to get started"
      title="Create your account"
      subtitle="Join thousands of students studying smarter with AI."
    >
      <form onSubmit={handleSubmit(onSubmit)} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }} noValidate>
        <Input label="Full Name" type="text" placeholder="Arjun Kumar"
          error={errors.name?.message} {...register('name')} />
        <Input label="Email Address" type="email" placeholder="you@example.com"
          error={errors.email?.message} {...register('email')} />
        <Input label="Password" type="password" placeholder="Min 8 chars, 1 uppercase, 1 symbol"
          error={errors.password?.message}
          hint="Use 8+ characters with uppercase, number and symbol"
          {...register('password')} />
        <Input label="Confirm Password" type="password" placeholder="Repeat your password"
          error={errors.confirmPassword?.message} {...register('confirmPassword')} />

        {serverError && (
          <div style={{ padding: '12px 14px', background: 'var(--error-bg)', border: '1px solid rgba(192,57,43,0.15)', borderRadius: 'var(--radius-sm)', fontSize: '13px', color: 'var(--error)' }}>
            {serverError}
          </div>
        )}

        <Button type="submit" loading={loading}>Create Account</Button>

        <p style={{ textAlign: 'center', fontSize: '13px', color: 'var(--text-muted)' }}>
          Already have an account?{' '}
          <Link to="/login" style={{ color: 'var(--text-primary)', fontWeight: '500', borderBottom: '1px solid var(--border-strong)' }}>
            Log in
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
};

export default SignupPage;