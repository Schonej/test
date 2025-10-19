// File: web/src/app/register/page.tsx
'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import TextInput from '@/components/ui/TextInput';
import SelectInput from '@/components/ui/SelectInput';
import Button from '@/components/ui/Button';
import Modal from '@/components/ui/Modal';
import { register } from '@/lib/api/auth';

const roleOptions = [
  { value: 'Admin', label: 'Admin' },
  { value: 'Coach', label: 'Coach' },
  { value: 'Parent', label: 'Parent' },
  { value: 'Wrestler', label: 'Wrestler' },
];

const roleDesc: Record<string, string> = {
  Admin: 'For tournament organizers and hosts. Must be validated before managing events.',
  Coach: 'Manage teams, register athletes, and view exclusive performance tools.',
  Parent: 'Register your wrestler, track matches, and receive event updates.',
  Wrestler: 'Access your profile, tournament history, and results.',
};

const errorMessages: Record<string, string> = {
  'User with that email already exists.': 'An account with that email already exists. Please log in or use "Forgot Password".',
  'Signup already pending. Check your email.': 'A signup request is already pending for this email. Please check your email (and spam folder) for the verification link.',
  'Parent email is required for users under 13.': 'Parent email is required for users under 13. Please provide a parent or guardian’s email.',
  'Password must be at least 8 characters.': 'Password must be at least 8 characters.',
  'Invalid date_of_birth format.': 'Please enter a valid date of birth.',
  'All fields are required except parentEmail.': 'Please fill out all required fields.',
};

function getAge(dateString: string) {
  if (!dateString) return 0;
  const today = new Date();
  const birthDate = new Date(dateString);
  let age = today.getFullYear() - birthDate.getFullYear();
  const m = today.getMonth() - birthDate.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
    age--;
  }
  return age;
}

function getErrorMessage(err: unknown): string {
  if (
    typeof err === 'object' &&
    err !== null &&
    'response' in err &&
    typeof (err as { response?: unknown }).response === 'object'
  ) {
    const response = (err as { response?: unknown }).response;
    if (
      response &&
      typeof response === 'object' &&
      'data' in response &&
      typeof (response as { data?: unknown }).data === 'object'
    ) {
      const data = (response as { data?: unknown }).data;
      if (data && typeof data === 'object' && 'error' in data && typeof (data as { error?: unknown }).error === 'string') {
        return (data as { error: string }).error;
      }
    }
  }
  if (typeof err === 'object' && err !== null && 'error' in err && typeof (err as { error?: unknown }).error === 'string') {
    return (err as { error: string }).error;
  }
  if (typeof err === 'object' && err !== null && 'message' in err && typeof (err as { message?: unknown }).message === 'string') {
    return (err as { message: string }).message;
  }
  return '';
}

function DateOfBirthRoller({
  value,
  onChange,
  required,
  className,
  labelClassName,
}: {
  value: string;
  onChange: (val: string) => void;
  required?: boolean;
  className?: string;
  labelClassName?: string;
}) {
  return (
    <TextInput
      label="Date of Birth *"
      type="date"
      value={value}
      onChange={onChange}
      labelClassName={labelClassName}
      inputClassName={className}
      autoComplete="bday"
      required={required}
    />
  );
}

export default function RegisterPage() {
  const router = useRouter();

  // Form state
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');

  // Parent approval flow
  const [showParentModal, setShowParentModal] = useState(false);
  const [parentEmail, setParentEmail] = useState('');
  const [parentError, setParentError] = useState('');

  // UI state
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false); // Success modal
  const [error, setError] = useState('');

  const passwordFeedback =
    confirmPassword.length > 0
      ? password === confirmPassword
        ? <span className="text-[#109961]">Passwords match!</span>
        : <span className="text-[#EF4444]">Passwords do not match.</span>
      : null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!firstName || !lastName || !username || !email || !role || !password || !confirmPassword || !dateOfBirth) {
      setError('Please fill out all fields.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    const userAge = getAge(dateOfBirth);
    if (userAge < 13) {
      setShowParentModal(true);
      return;
    }

    await handleRegister({ parentEmail: null });
  };

  const handleRegister = async ({ parentEmail }: { parentEmail: string | null }) => {
    setLoading(true);
    setError('');
    try {
      await register({
        username,
        email,
        password,
        roles: [role],
        first_name: firstName,
        last_name: lastName,
        date_of_birth: dateOfBirth,
        parentEmail,
      });
      setModalOpen(true);
      setShowParentModal(false);
    } catch (err: unknown) {
      const message = getErrorMessage(err);
      setError(errorMessages[message] || 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleParentContinue = async () => {
    setParentError('');
    if (!parentEmail || !/^[^@]+@[^@]+\.[^@]+$/.test(parentEmail)) {
      setParentError('Please enter a valid parent email.');
      return;
    }
    await handleRegister({ parentEmail });
  };

  const handleModalClose = () => {
    setModalOpen(false);
    router.push('/login');
  };

  return (
    <>
      <div className="flex justify-center items-center min-h-screen bg-primary font-rajdhani">
        <form
          onSubmit={handleSubmit}
          className="w-[980px] max-w-full bg-primary rounded-2xl px-12 py-8 grid grid-cols-3 gap-x-8 gap-y-6 shadow-2xl"
          style={{ minHeight: 500 }}
        >
          {/* --- Row 1 --- */}
          <TextInput
            label="First Name *"
            value={firstName}
            onChange={setFirstName}
            placeholder="First Name"
            autoComplete="given-name"
            labelClassName="text-white"
            inputClassName="bg-primary text-white border-white rounded-xl focus:border-accent font-rajdhani text-2xl py-3 placeholder:text-lg placeholder:text-gray-400"
            required
          />
          <TextInput
            label="Last Name *"
            value={lastName}
            onChange={setLastName}
            placeholder="Last Name"
            autoComplete="family-name"
            labelClassName="text-white"
            inputClassName="bg-primary text-white border-white rounded-xl focus:border-accent font-rajdhani text-2xl py-3 placeholder:text-lg placeholder:text-gray-400"
            required
          />
          <SelectInput
            label="Your Role *"
            value={role}
            onChange={setRole}
            options={roleOptions}
            placeholder="Select Role"
            labelClassName="text-white"
            selectClassName="bg-primary text-white border-white rounded-xl font-rajdhani text-2xl py-3"
            name="role"
            required
          />

          {/* --- Row 2 --- */}
          <TextInput
            label="Username *"
            value={username}
            onChange={setUsername}
            placeholder="Username"
            autoComplete="username"
            labelClassName="text-white"
            inputClassName="bg-primary text-white border-white rounded-xl focus:border-accent font-rajdhani text-2xl py-3 placeholder:text-lg placeholder:text-gray-400"
            required
          />
          <TextInput
            label="Email Address *"
            type="email"
            value={email}
            onChange={setEmail}
            placeholder="Email Address"
            autoComplete="email"
            labelClassName="text-white"
            inputClassName="bg-primary text-white border-white rounded-xl focus:border-accent font-rajdhani text-2xl py-3 placeholder:text-lg placeholder:text-gray-400"
            required
          />
          <DateOfBirthRoller
            value={dateOfBirth}
            onChange={setDateOfBirth}
            labelClassName="text-white"
            className="bg-primary text-white border-white rounded-xl focus:border-accent font-rajdhani text-2xl py-3"
            required
          />

          {/* --- Row 3 --- */}
          <TextInput
            label="Password *"
            type="password"
            value={password}
            onChange={setPassword}
            placeholder="Password"
            autoComplete="new-password"
            labelClassName="text-white"
            inputClassName="bg-primary text-white border-white rounded-xl focus:border-accent font-rajdhani text-2xl py-3 placeholder:text-lg placeholder:text-gray-400"
            required
          />
          <div>
            <TextInput
              label="Confirm Password *"
              type="password"
              value={confirmPassword}
              onChange={setConfirmPassword}
              placeholder="Confirm Password"
              autoComplete="new-password"
              labelClassName="text-white"
              inputClassName="bg-primary text-white border-white rounded-xl focus:border-accent font-rajdhani text-2xl py-3 placeholder:text-lg placeholder:text-gray-400"
              required
            />
            {passwordFeedback && <div className="mt-1">{passwordFeedback}</div>}
          </div>
          <div className="flex items-center min-h-[56px]">
            {role && (
              <div className="text-xs bg-accent/10 text-white border-l-4 border-accent p-3 rounded font-rajdhani w-full">
                <span className="font-bold">{role}:</span>{' '}
                {roleDesc[role as keyof typeof roleDesc]}
              </div>
            )}
          </div>

          {/* --- Bottom Row --- */}
          <div className="col-span-1 flex items-center mt-4">
            <span className="text-sm text-white font-rajdhani">
              Already have an account?{' '}
              <a href="/login" className="text-accent font-bold underline hover:text-accent/80">
                Log in
              </a>
            </span>
          </div>
          <div className="col-span-1" />
          <div className="col-span-1 flex justify-end mt-4">
            <Button
              type="submit"
              className="px-8 py-3 bg-accent text-[#111927] text-xl font-extrabold rounded-lg shadow-sm transition hover:bg-accent/80"
              disabled={loading}
            >
              {loading ? 'Creating…' : 'Create Account'}
            </Button>
          </div>

          {error && (
            <div className="col-span-3 text-[#EF4444] text-sm font-bold mt-2">{error}</div>
          )}
        </form>
      </div>

      {/* Parent Email Modal (if under 13) */}
      <Modal
        isOpen={showParentModal}
        onClose={() => setShowParentModal(false)}
        title="Parental Consent Required"
        hideClose={false}
        size="md"
      >
        <div className="flex flex-col items-center gap-3 pb-2">
          <div className="text-lg font-bold text-[#111927] text-center">
            Users under 13 must have a parent or guardian’s email to register.
          </div>
          <div className="font-normal text-base text-[#111927] text-center">
            Please enter your parent or guardian’s email address. <br />
            We’ll send them instructions to approve your account. <br />
            <span className="font-bold text-[#EF4444]">You cannot register without parent approval.</span>
          </div>
          <TextInput
            label="Parent Email Address *"
            type="email"
            value={parentEmail}
            onChange={setParentEmail}
            labelClassName="text-[#111927]"
            inputClassName="bg-white text-[#111927] border-[#374151] rounded-xl"
            required
          />
          {parentError && <div className="text-[#EF4444] text-sm mt-1">{parentError}</div>}
          <div className="flex justify-end mt-2 w-full">
            <Button
              className="px-8 py-2 text-lg font-bold rounded-lg bg-primary text-accent border border-[#374151]"
              onClick={handleParentContinue}
              disabled={loading}
            >
              Continue
            </Button>
          </div>
        </div>
      </Modal>

      {/* Success Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={handleModalClose}
        title="Welcome!"
        size="md"
        hideClose
        className="!rounded-xl"
        bodyClassName="bg-accent/40"
      >
        <div className="flex flex-col items-center gap-3 pb-2">
          <svg className="w-12 h-12 text-accent" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" fill="none" />
            <path d="M8 13l3 3 5-5" stroke="currentColor" strokeWidth="2" fill="none" />
          </svg>
          <div className="text-[#111927] text-xl font-bold font-rajdhani text-center">
            Account has been successfully created.
          </div>
          <div className="font-normal text-base text-[#111927] text-center">
            Verify your email address to access your new account.
          </div>
        </div>
        <div className="flex justify-end mt-2">
          <Button
            className="px-8 py-2 text-lg font-bold rounded-lg bg-primary text-accent border border-[#374151]"
            onClick={handleModalClose}
          >
            Confirm
          </Button>
        </div>
      </Modal>
    </>
  );
}
