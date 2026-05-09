/**
 * Production password rules:
 * - Minimum 8 characters
 * - At least one uppercase letter
 * - At least one lowercase letter
 * - At least one digit
 * - At least one special character
 */
const validatePassword = (password) => {
  const errors = [];

  if (!password || password.length < 8)
    errors.push('Password must be at least 8 characters');

  if (!/[A-Z]/.test(password))
    errors.push('Password must contain at least one uppercase letter');

  if (!/[a-z]/.test(password))
    errors.push('Password must contain at least one lowercase letter');

  if (!/[0-9]/.test(password))
    errors.push('Password must contain at least one digit');

  if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password))
    errors.push('Password must contain at least one special character');

  return {
    valid: errors.length === 0,
    errors,
  };
};

module.exports = validatePassword;