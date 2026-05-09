const blockedDomains = [
  'mailinator.com', 'tempmail.com', 'guerrillamail.com',
  'throwaway.email', 'yopmail.com', 'sharklasers.com',
  'trashmail.com', 'maildrop.cc', 'dispostable.com',
  'fakeinbox.com', '10minutemail.com', 'temp-mail.org',
  'getnada.com', 'mailnull.com', 'spamgourmet.com',
];

const validateEmail = (email) => {
  const errors = [];

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    errors.push('Please enter a valid email address');
    return { valid: false, errors };
  }

  const domain = email.split('@')[1].toLowerCase();

  if (blockedDomains.includes(domain)) {
    errors.push('Disposable email addresses are not allowed');
    return { valid: false, errors };
  }

  const tld = domain.split('.').pop();
  if (tld.length < 2) {
    errors.push('Please enter a valid email domain');
    return { valid: false, errors };
  }

  return { valid: true, errors: [] };
};

module.exports = validateEmail;