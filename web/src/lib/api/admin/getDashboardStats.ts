export async function getDashboardStats() {
    const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/admin/stats`);
    if (!res.ok) throw new Error('Failed to fetch dashboard stats');
    return res.json();
  }
  