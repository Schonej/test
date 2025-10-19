'use client';

import { useState, useEffect, FormEvent } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import TextInput from '@/components/ui/TextInput';
import Button from '@/components/ui/Button';
import Spinner from '@/components/ui/LoadingSpinner';
import { useAuthStore } from '@/stores/useAuthStore';

type Step = 'login' | 'verify' | 'done';

interface ChildInfo {
  first_name: string;
  last_name: string;
  email: string;
  parentEmail: string;
}

interface ApprovalInfoResponse {
  child: ChildInfo;
}

export default function ParentApprovePage() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const token = searchParams.get('token') || '';
  const [loading, setLoading] = useState<boolean>(true);
  const [childInfo, setChildInfo] = useState<ChildInfo | null>(null);
  const [step, setStep] = useState<Step>('login');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Auth state
  const { isAuthenticated, login } = useAuthStore();

  // Password (required to approve)
  const [password, setPassword] = useState<string>('');
  const [submitLoading, setSubmitLoading] = useState<boolean>(false);

  // Load child info from backend with token
  useEffect(() => {
    if (!token) {
      setError('No approval token provided.');
      setLoading(false);
      return;
    }
    const fetchChildInfo = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/auth/parent-approval-info?token=${token}`);
        if (!res.ok) {
          const { error: resError } = await res.json();
          throw new Error(resError || 'Invalid approval link');
        }
        const data: ApprovalInfoResponse = await res.json();
        setChildInfo(data.child);
        setStep(isAuthenticated ? 'verify' : 'login');
      } catch (fetchErr) {
        setError(fetchErr instanceof Error ? fetchErr.message : 'Could not load approval request.');
      } finally {
        setLoading(false);
      }
    };
    fetchChildInfo();
    // no eslint-disable here: dependencies are correct for modern Next.js
  }, [token, isAuthenticated]);

  // Handle parent login
  const handleLogin = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const email = childInfo?.parentEmail || '';
    try {
      await login(email, password);
      setStep('verify');
    } catch (loginErr) {
      setError(loginErr instanceof Error ? loginErr.message : 'Login failed');
    } finally {
      setLoading(false);
      setPassword('');
    }
  };

  // Handle approve/reject action
  const handleDecision = async (action: 'approved' | 'rejected') => {
    setSubmitLoading(true);
    setError(null);
    setSuccess(null);
    try {
      const res = await fetch('/api/auth/parent-approve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, action, password }),
      });
      const data: { message?: string; error?: string } = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unknown error');
      setSuccess(data.message || 'Success!');
      setStep('done');
    } catch (decisionErr) {
      setError(decisionErr instanceof Error ? decisionErr.message : 'Action failed.');
    } finally {
      setSubmitLoading(false);
      setPassword('');
    }
  };

  // Step 1 — Loading or Error
  if (loading) {
    return (
      <div className="w-full max-w-md mx-auto py-12 flex flex-col items-center">
        <Spinner />
        <div className="mt-4 text-lg text-gray-600">Loading approval request...</div>
      </div>
    );
  }
  if (error) {
    return (
      <div className="w-full max-w-md mx-auto py-12">
        <div className="text-red-600 text-center">{error}</div>
      </div>
    );
  }

  // Step 2 — Login required
  if (step === 'login') {
    return (
      <div className="w-full max-w-md mx-auto py-12">
        <h2 className="text-xl font-semibold mb-2 text-center">Parent Login Required</h2>
        <div className="mb-4 text-gray-600 text-center">
          To approve or reject this request, please log in with your parent account.
        </div>
        <form onSubmit={handleLogin} className="space-y-4">
          <TextInput
            label="Parent Email"
            name="email"
            type="email"
            value={childInfo?.parentEmail || ''}
            onChange={() => {}}
            disabled
          />
          <TextInput
            label="Password"
            name="password"
            type="password"
            value={password}
            onChange={setPassword}
            required
          />
          <Button type="submit" className="w-full" loading={loading}>
            Log In as Parent
          </Button>
        </form>
      </div>
    );
  }

  // Step 3 — Approve or Reject
  if (step === 'verify' && childInfo) {
    return (
      <div className="w-full max-w-md mx-auto py-12">
        <h2 className="text-xl font-semibold mb-2 text-center">Parental Approval</h2>
        <div className="mb-4 text-gray-700 text-center">
          <strong>{childInfo.first_name} {childInfo.last_name}</strong> ({childInfo.email}) has requested to create a Smart Wrestler account.
        </div>
        <div className="mb-6 text-center text-gray-500 text-sm">
          Federal law (COPPA) requires your approval for children under 13 to use this platform.
        </div>
        <div className="mb-2 text-gray-600 font-medium">
          Is this your child, and do you approve this registration?
        </div>
        <form
          onSubmit={e => {
            e.preventDefault();
            handleDecision('approved');
          }}
          className="space-y-4"
        >
          <TextInput
            label="Confirm Parent Password"
            name="password"
            type="password"
            value={password}
            onChange={setPassword}
            required
          />
          <Button type="submit" className="w-full" loading={submitLoading}>
            Yes, Approve & Create Account
          </Button>
        </form>
        <div className="mt-4 text-center">
          <Button
            type="button"
            className="w-full bg-red-600 hover:bg-red-700"
            onClick={() => handleDecision('rejected')}
            loading={submitLoading}
            variant="danger"
          >
            No, This Is Not My Child
          </Button>
        </div>
        {error && <div className="mt-4 text-red-600 text-center">{error}</div>}
      </div>
    );
  }

  // Step 4 — Done
  if (step === 'done' && success) {
    return (
      <div className="w-full max-w-md mx-auto py-12">
        <div className="text-green-700 text-lg text-center font-semibold">{success}</div>
        <div className="mt-4 text-center">
          <Button onClick={() => router.push('/login')} className="mt-2">
            Go to Login
          </Button>
        </div>
      </div>
    );
  }

  return null;
}
