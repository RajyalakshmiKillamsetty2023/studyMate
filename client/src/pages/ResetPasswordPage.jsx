import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useParams, useNavigate } from 'react-router-dom';
import { resetPasswordAPI } from '../api/auth';
import { resetPasswordSchema } from '../utils/validationSchemas';
import AuthLayout from '../components/ui/AuthLayout';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';

const ResetPasswordPage = () => {
  const { token } = useParams();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(false);

  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(resetPasswordSchema),
  });

  const onSubmit = async (data) => {
    try {
      setLoading(true);
      setServerError('');
      await resetPasswordAPI(token, { password: data.password });
      navigate('/login');
    } catch (err) {
      setServerError(err.response?.data?.message || 'Reset link is invalid or expired.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      badge="✦ Almost there"
      title="Set a new password"
      subtitle="Choose a strong password you haven't used before."
    >
      <form onSubmit={handleSubmit(onSubmit)} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }} noValidate>
        <Input label="New Password" type="password" placeholder="Min 8 chars, 1 uppercase, 1 symbol"
          hint="Use 8+ characters with uppercase, number and symbol"
          error={errors.password?.message} {...register('password')} />
        <Input label="Confirm New Password" type="password" placeholder="Repeat your password"
          error={errors.confirmPassword?.message} {...register('confirmPassword')} />

        {serverError && (
          <div style={{ padding: '12px 14px', background: 'var(--error-bg)', border: '1px solid rgba(192,57,43,0.15)', borderRadius: 'var(--radius-sm)', fontSize: '13px', color: 'var(--error)' }}>
            {serverError}
          </div>
        )}

        <Button type="submit" loading={loading}>Reset Password</Button>
      </form>
    </AuthLayout>
  );
};

export default ResetPasswordPage;