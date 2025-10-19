// web/src/components/layout/Sidebar.tsx
'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useParams } from 'next/navigation';
import { useSession } from '@/lib/hooks/useSession';
import type { Role } from '@/stores/useAuthStore';

// --- NAV CONFIG ---
interface NavLink {
  label: string;
  href: string;
  needs?: Array<'tournamentId' | 'matchId'>; // when present, only show if param exists
}

interface NavGroup {
  title: string;
  links: NavLink[];
}

type SidebarRole = Role | 'Guest';

const navConfig: Record<SidebarRole, NavGroup[]> = {
  Guest: [
    {
      title: 'General',
      links: [
        { label: 'Log In', href: '/login' },
        { label: 'Register', href: '/register' },
        { label: 'Host a Tournament', href: '/login' },
        { label: 'Documentation', href: '/docs' },
        { label: 'Contact Support', href: '/contact' },
        { label: 'System Status', href: '/status' },
      ],
    },
  ],

  Wrestler: [
    {
      title: 'Main',
      links: [
        { label: 'Dashboard', href: '/dashboard/athlete' },
        { label: 'Tournaments', href: '/dashboard/athlete/tournament' },
        { label: 'Notifications', href: '/dashboard/notifications' },
        { label: 'Documentation', href: '/docs' },
      ],
    },
    {
      title: 'Account',
      links: [
        { label: 'Profile', href: '/dashboard/athlete/profile' },
        { label: 'My Account', href: '/dashboard/athlete/account' },
        { label: 'Settings', href: '/dashboard/settings' },
        { label: 'Logout', href: '/logout' },
      ],
    },
  ],

  Parent: [
    {
      title: 'Main',
      links: [
        { label: 'Dashboard', href: '/dashboard/parent' },
        { label: 'Tournaments', href: '/dashboard/parent/tournaments' },
        { label: 'Payments', href: '/dashboard/parent/payments' },
        { label: 'Subscriptions', href: '/dashboard/parent/subscriptions' },
        { label: 'Notifications', href: '/dashboard/notifications' },
      ],
    },
    {
      title: 'Manage',
      links: [{ label: 'My Athletes', href: '/dashboard/parent/athletes' }],
    },
    {
      title: 'Account',
      links: [
        { label: 'My Account', href: '/dashboard/parent/account' },
        { label: 'Settings', href: '/dashboard/settings' },
        { label: 'Documentation', href: '/docs' },
        { label: 'Logout', href: '/logout' },
      ],
    },
  ],

  Coach: [
    {
      title: 'Main',
      links: [
        { label: 'Dashboard', href: '/dashboard/coach' },
        { label: 'Tournaments', href: '/dashboard/coach/tournaments' },
        { label: 'Notifications', href: '/dashboard/notifications' },
        { label: 'My Wrestlers', href: '/dashboard/coach/wrestlers' },
      ],
    },
    {
      title: 'Actions',
      links: [
        {
          label: 'Register Wrestlers',
          href: '/dashboard/coach/tournaments/[id]/register',
          needs: ['tournamentId'],
        },
      ],
    },
    {
      title: 'Account',
      links: [
        { label: 'My Account', href: '/dashboard/coach/account' },
        { label: 'Settings', href: '/dashboard/settings' },
        { label: 'Documentation', href: '/docs' },
        { label: 'Logout', href: '/logout' },
      ],
    },
  ],

  Admin: [
    // Always-visible admin links (no context needed)
    {
      title: 'Tournaments',
      links: [
        { label: 'Tournament Management', href: '/dashboard/admin/tournament' },
        { label: 'Create Tournament', href: '/dashboard/admin/tournament/create' },
        { label: 'Notifications', href: '/dashboard/notifications' },
      ],
    },
    // Contextual tournament links (appear only when :id exists)
    {
      title: 'This Tournament',
      links: [
        { label: 'Overview', href: '/dashboard/admin/tournament/[id]', needs: ['tournamentId'] },
        { label: 'Brackets', href: '/dashboard/admin/tournament/[id]/brackets', needs: ['tournamentId'] },
        { label: 'Check-In & Seeding', href: '/dashboard/admin/tournament/[id]/checkin', needs: ['tournamentId'] },
        { label: 'Register Wrestlers', href: '/dashboard/admin/tournament/[id]/register', needs: ['tournamentId'] },
        { label: 'Edit Tournament', href: '/dashboard/admin/tournament/[id]/edit', needs: ['tournamentId'] },
        { label: 'Weigh-In Review', href: '/dashboard/admin/tournament/[id]/weighIn', needs: ['tournamentId'] }, // note: route spelling may 404 until aligned
        { label: 'Matches', href: '/dashboard/admin/tournament/[id]/matches', needs: ['tournamentId'] },
        { label: 'Tournament Notifications', href: '/dashboard/admin/tournament/[id]/notifications', needs: ['tournamentId'] },
        {
          label: 'Match Details',
          href: '/dashboard/admin/tournament/[id]/matches/[matchId]',
          needs: ['tournamentId', 'matchId'],
        },
      ],
    },
    {
      title: 'Admin Tools',
      links: [
        { label: 'Users', href: '/dashboard/admin/users' },
        { label: 'User Access', href: '/dashboard/admin/access' },
      ],
    },
    {
      title: 'Account & Support',
      links: [
        { label: 'My Account', href: '/dashboard/admin' },
        { label: 'Settings', href: '/dashboard/settings' },
        { label: 'Documentation', href: '/docs' },
        { label: 'Logout', href: '/logout' },
      ],
    },
  ],

  SuperAdmin: [
    // Always-visible platform controls for SuperAdmin
    {
      title: 'Platform',
      links: [
        { label: 'SuperAdmin Panel', href: '/dashboard/SuperAdmin' },
        { label: 'System Admin Panel', href: '/dashboard/admin/system' }, // gated by page itself
        { label: 'All Events', href: '/dashboard/admin/tournament' },
        { label: 'Create Tournament', href: '/dashboard/admin/tournament/create' },
        { label: 'Reports & Analytics', href: '/dashboard/superAdmin/analytics' },
        { label: 'App Settings', href: '/dashboard/superAdmin/settings' },
        { label: 'System Logs', href: '/dashboard/admin/logs' },
        { label: 'User Access', href: '/dashboard/admin/access' },
      ],
    },
    // Contextual tournament links (appear only when :id exists)
    {
      title: 'This Tournament',
      links: [
        { label: 'Overview', href: '/dashboard/admin/tournament/[id]', needs: ['tournamentId'] },
        { label: 'Brackets', href: '/dashboard/admin/tournament/[id]/brackets', needs: ['tournamentId'] },
        { label: 'Check-In & Seeding', href: '/dashboard/admin/tournament/[id]/checkin', needs: ['tournamentId'] },
        { label: 'Register Wrestlers', href: '/dashboard/admin/tournament/[id]/register', needs: ['tournamentId'] },
        { label: 'Edit Tournament', href: '/dashboard/admin/tournament/[id]/edit', needs: ['tournamentId'] },
        { label: 'Weigh-In Review', href: '/dashboard/admin/tournament/[id]/weighIn', needs: ['tournamentId'] },
        { label: 'Matches', href: '/dashboard/admin/tournament/[id]/matches', needs: ['tournamentId'] },
        { label: 'Tournament Notifications', href: '/dashboard/admin/tournament/[id]/notifications', needs: ['tournamentId'] },
        {
          label: 'Match Details',
          href: '/dashboard/admin/tournament/[id]/matches/[matchId]',
          needs: ['tournamentId', 'matchId'],
        },
      ],
    },
    {
      title: 'Account & Support',
      links: [
        { label: 'My Account', href: '/dashboard/superAdmin' },
        { label: 'Settings', href: '/dashboard/settings' },
        { label: 'Documentation', href: '/docs' },
        { label: 'Logout', href: '/logout' },
      ],
    },
  ],

  Volunteer: [
    {
      title: 'Main',
      links: [
        { label: 'Assigned Tournaments', href: '/dashboard/volunteer/tournament' },
        { label: 'Check-ins', href: '/dashboard/volunteer/checkin' },
      ],
    },
    {
      title: 'On-Site',
      links: [
        { label: 'Weigh-ins', href: '/dashboard/volunteer/tournament/[id]/weighIn', needs: ['tournamentId'] },
        { label: 'Match Table', href: '/dashboard/volunteer/tournament/[id]/matches', needs: ['tournamentId'] },
      ],
    },
    {
      title: 'Account & Support',
      links: [
        { label: 'My Account', href: '/dashboard/volunteer/account' },
        { label: 'Settings', href: '/dashboard/settings' },
        { label: 'Documentation', href: '/docs' },
        { label: 'Logout', href: '/logout' },
      ],
    },
  ],

  Staff: [
    {
      title: 'Main',
      links: [{ label: 'Event Dashboard', href: '/dashboard/staff' }],
    },
    {
      title: 'On-Site',
      links: [
        { label: 'Weigh-ins', href: '/dashboard/staff/tournament/[id]/weighIn', needs: ['tournamentId'] },
        { label: 'Matches', href: '/dashboard/staff/tournament/[id]/matches', needs: ['tournamentId'] },
      ],
    },
    {
      title: 'Account & Support',
      links: [
        { label: 'My Account', href: '/dashboard/staff/account' },
        { label: 'Settings', href: '/dashboard/settings' },
        { label: 'Documentation', href: '/docs' },
        { label: 'Logout', href: '/logout' },
      ],
    },
  ],

  Referee: [
    {
      title: 'Main',
      links: [
        { label: 'Assigned Matches', href: '/dashboard/referee/matches' },
        { label: 'Score Entry', href: '/dashboard/referee/score' },
      ],
    },
    {
      title: 'Account & Support',
      links: [
        { label: 'My Account', href: '/dashboard/referee/account' },
        { label: 'Settings', href: '/dashboard/settings' },
        { label: 'Documentation', href: '/docs' },
        { label: 'Logout', href: '/logout' },
      ],
    },
  ],
};

// --- HELPERS ---
function escapeRegex(str: string) {
  return str.replace(/[-/\^$*+?.()|[\]{}]/g, '\\$&');
}

function isActiveLink(pathname: string, href: string) {
  const escaped = escapeRegex(href);
  const regex = new RegExp(`^${escaped}(?:/|$)`);
  return regex.test(pathname);
}

// --- SIDEBAR ---
export default function Sidebar() {
  const pathname = usePathname();
  const params = useParams();
  const tournamentId = params?.id as string | undefined;
  const matchId = params?.matchId as string | undefined;
  const { isAuthenticated, role } = useSession();
  const effectiveRole: SidebarRole = (role as SidebarRole) || 'Guest';

  // Build groups + resolve links (hybrid: generic always show; scoped gated by needs)
  const groups = navConfig[effectiveRole]
    .map(({ title, links }) => {
      const visible = links
        .filter(({ needs }) =>
          !needs ||
          needs.every((n) =>
            n === 'tournamentId' ? Boolean(tournamentId) : Boolean(matchId)
          )
        )
        .map(({ label, href }) => {
          let real = href;
          if (tournamentId) real = real.replace('[id]', String(tournamentId));
          if (matchId) real = real.replace('[matchId]', String(matchId));
          // Safety: if a placeholder somehow remains, strip that segment to avoid broken rendering
          real = real.replace(/\/\[[^\]]+\]/g, '');
          return { label, href: real };
        });
      return { title, links: visible };
    })
    .filter((g) => g.links.length > 0);

  const [openSections, setOpenSections] = useState<Record<string, boolean>>(
    Object.fromEntries(groups.map((g) => [g.title, true]))
  );

  return (
    <aside
      role="navigation"
      aria-label="Sidebar"
      className="w-64 min-h-screen bg-primary text-white p-8 border-r border-accent/30 shadow-lg flex flex-col font-rajdhani"
    >
      <h2 className="text-2xl font-bold font-abeezee mb-8 tracking-wide">
        {isAuthenticated ? `Your ${role} Dashboard` : 'Welcome 👋'}
      </h2>

      <nav className="flex-1 overflow-y-auto">
        {groups.map(({ title, links }) => (
          <div key={title} className="mb-6">
            <button
              onClick={() =>
                setOpenSections((prev) => ({
                  ...prev,
                  [title]: !prev[title],
                }))
              }
              aria-expanded={!!openSections[title]}
              className="w-full text-left font-bold font-rajdhani text-accent mb-3 flex justify-between items-center text-base focus:outline-none"
            >
              {title}
              <span aria-hidden="true" className="text-accent text-xl">
                {openSections[title] ? '▾' : '▸'}
              </span>
            </button>

            {openSections[title] && (
              <div className="space-y-2 pl-3">
                {links.map(({ label, href }) => {
                  const active = isActiveLink(pathname, href);
                  return (
                    <Link
                      key={`${title}-${href}`}
                      href={href}
                      aria-current={active ? 'page' : undefined}
                      className={`block px-4 py-2 rounded-xl text-base font-rajdhani font-medium transition-colors ${
                        active
                          ? 'bg-accent text-primary shadow'
                          : 'text-white hover:bg-accent/20'
                      }`}
                    >
                      {label}
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        ))}
      </nav>

      {!isAuthenticated && (
        <div className="mt-10 text-xs font-rajdhani text-accent/80">
          To track wrestlers, get notifications, or host events — create a free account.
        </div>
      )}
    </aside>
  );
}
