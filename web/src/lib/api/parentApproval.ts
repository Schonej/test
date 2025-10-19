import { ParentApprovalInfo } from '../../types/ParentApprovalInfo';

export async function fetchParentApprovalInfo(token: string): Promise<ParentApprovalInfo> {
  const res = await fetch(`/api/auth/parent-approval-info?token=${encodeURIComponent(token)}`);
  if (!res.ok) {
    throw new Error((await res.json()).error || 'Failed to fetch parent approval info');
  }
  return res.json();
}