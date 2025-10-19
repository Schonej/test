// File: web/src/app/docs/page.tsx
'use client';

import React from 'react';
import SectionWrapper from '@/components/layout/SectionWrapper';

export default function DocumentationPage() {
  return (
    <SectionWrapper title="Smart Wrestler Documentation">
      <div className="prose max-w-none">
        <h2>📘 Smart Wrestler User Guide</h2>
        <p>
          Welcome to <strong>Smart Wrestler</strong>, the all-in-one tournament management and live scoring platform. This documentation will help you navigate the key features, flows, and best practices for each role.
        </p>

        <h3>🚀 Quick Start</h3>
        <ol>
          <li>
            <strong>Sign Up &amp; Log In</strong>: Create your account by selecting your role (Coach, Parent, Wrestler, Staff, Admin). Then log in to access your dashboard.
          </li>
          <li>
            <strong>Explore Your Dashboard</strong>: Your main dashboard page surfaces upcoming events, notifications, and quick links relevant to your role.
          </li>
          <li>
            <strong>Use the Sidebar</strong>: The sidebar menu adapts dynamically. Links requiring a tournament or match context appear once you drill into a specific tournament page.
          </li>
        </ol>

        <h3>🔑 Role-Based Workflows</h3>
        <h4>Coach</h4>
        <ul>
          <li>
            <strong>Manage Athletes</strong>: Under <em>Register Wrestlers</em>, add or remove wrestlers for your tournaments.
          </li>
          <li>
            <strong>View Bracket</strong>: Access the bracket editor to adjust match pairings and view progression.
          </li>
          <li>
            <strong>Notifications</strong>: Stay updated on weigh-in schedules or bracket changes via your Notifications page.
          </li>
        </ul>

        <h4>Parent</h4>
        <ul>
          <li>
            <strong>Monitor Child Athletes</strong>: Use <em>My Athletes</em> to review each child’s upcoming matches, past results, and performance stats.
          </li>
          <li>
            <strong>Manage Payments</strong>: Securely handle tournament fees and subscriptions under the Payments section.
          </li>
          <li>
            <strong>Tournament Access</strong>: View tournament details, brackets, and live scoring from the Tournaments page.
          </li>
        </ul>

        <h4>Wrestler</h4>
        <ul>
          <li>
            <strong>Profile</strong>: Keep your weight class, team affiliation, and personal details up to date.
          </li>
          <li>
            <strong>Upcoming Matches</strong>: Your Dashboard lists scheduled matches; click through for live scoring and history.
          </li>
          <li>
            <strong>Results & Stats</strong>: After each match, view detailed stats, win methods, and bracket progression.
          </li>
        </ul>

        <h4>Staff &amp; Volunteer</h4>
        <ul>
          <li>
            <strong>Assigned Tournaments</strong>: See your event assignments and volunteer roles.
          </li>
          <li>
            <strong>On-Site Operations</strong>: Use <em>Weigh-ins</em> to record weigh-in data, and the <em>Match Table</em> to monitor live matches and assist referees.
          </li>
          <li>
            <strong>Live Scoring Support</strong>: Though scoring is handled by referees, you can view real-time updates in the Match Table.
          </li>
        </ul>

        <h4>Admin &amp; SuperAdmin</h4>
        <ul>
          <li>
            <strong>Tournament Setup</strong>: Create new tournaments, configure divisions, weight classes, and schedule via the Admin Panel.
          </li>
          <li>
            <strong>Bracket Management</strong>: Automatically generate brackets, then fine-tune pairings, reseed, or handle byes.
          </li>
          <li>
            <strong>Live Scoring</strong>: Enter or watch live match scores. Use MatchActions to start, pause timer, update points, and complete matches.
          </li>
          <li>
            <strong>Reporting & Analytics</strong>: Export match results, generate PDF brackets, and view high-level analytics on event performance.
          </li>
          <li>
            <strong>User & System Control</strong>: Manage user access levels, system settings, support requests, and review audit logs.
          </li>
        </ul>

        <h3>🧭 Navigation Tips</h3>
        <ul>
          <li>
            The sidebar’s <em>Main</em> groups are always visible. <em>Tournaments</em> and <em>Matches</em> appear once you select a tournament.
          </li>
          <li>
            On match detail pages, use the live-scoring controls (start/pause timer, update scores, end match) embedded in the page body—not the sidebar.
          </li>
          <li>
            If you don’t see a link, check that you’re in the correct context (Dashboard → Tournament → Match).
          </li>
        </ul>

        <h3>❓ Need More Help?</h3>
        <p>
          Reach out via <em>Contact Support</em> for any issues, or check <em>System Status</em> for live service updates. We’re here to make tournament day run smoothly!
        </p>
      </div>
    </SectionWrapper>
  );
}
