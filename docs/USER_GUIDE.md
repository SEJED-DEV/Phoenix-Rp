# Phoenix RP — User Guide

This guide explains how to use the Phoenix RP website and its application and staff features. It is written for players, applicants, and staff members; no development knowledge is required.

## Contents

1. [Your account](#your-account)
2. [Navigation on desktop and mobile](#navigation-on-desktop-and-mobile)
3. [Profile, themes, and notifications](#profile-themes-and-notifications)
4. [Submitting an application](#submitting-an-application)
5. [Using the Staff Panel](#using-the-staff-panel)
6. [Updates, maintenance, and missing pages](#updates-maintenance-and-missing-pages)
7. [Troubleshooting](#troubleshooting)
8. [Getting help](#getting-help)

## Your account

### Sign in with Discord

1. On desktop, select **Login** in the floating header. On a phone, select **Login with Discord** in the bottom bar.
2. Discord opens an authorization screen. Review the requested identity access and approve it to continue.
3. You return to Phoenix RP. Your Discord name and avatar appear in the account control when sign-in succeeds.
4. Select your avatar or name to open your account menu.

The account menu can contain:

- **Profile** — open your profile and notification preferences.
- **Staff Panel** — shown only to accounts with staff access.
- **Owner Settings** — shown only to the owner.
- **Logout** — end the current website session.

Signing in does not automatically grant staff access. The community owner assigns staff roles and website permissions separately.

## Navigation on desktop and mobile

### Desktop

The floating header remains available while you browse. It contains the configured site links, theme control, notification bell when signed in, and your account control. The footer provides links to documentation, changelog, privacy information, terms, and community destinations.

### Mobile

The desktop header navigation is replaced by a fixed bottom bar:

- Your avatar/name opens the account menu.
- The notification bell opens your notifications when signed in.
- The menu button opens the configured navigation links and theme selector.
- If you are signed out, the account area displays the Discord login action.

The account menu and the navigation menu are separate custom controls. The navigation menu highlights the current page, closes after a link is selected, and can be dismissed with Escape or by tapping outside. The theme selector is available inside the mobile navigation panel.

## Profile, themes, and notifications

### Profile

Open the account menu and select **Profile**. Your displayed identity is provided by Discord. The profile page also contains notification settings for the current device.

### Themes

Choose one of four themes:

- **Phoenix** — the default branded appearance.
- **Light** — a brighter interface.
- **Dark** — a neutral dark interface.
- **System** — follows your device appearance preference.

On desktop, use the theme control in the header. On mobile, open the bottom-bar menu and use the Theme selector. The preference is stored in the browser and synchronized with the database when available.

### Notifications

Use the notification bell to view website notifications. To receive browser push notifications, open Profile and enable the relevant device settings. Your browser may ask permission; allow notifications only if you want them. If permission was previously blocked, change it in the browser's site settings.

Push support depends on the browser and device. Device focus modes and operating-system notification settings can also suppress alerts.

## Submitting an application

1. Open **Apply** from the site navigation or visit `/apply`.
2. Choose an available application form. Closed or unavailable forms cannot accept submissions.
3. Sign in with the Discord account that should be associated with your application.
4. Read the eligibility message before continuing. Some forms require specific Discord roles.
5. Complete every question carefully and submit the form once.

### Discord role eligibility

A form may use three role lists:

- **Allowed roles:** when this list is not empty, you must have at least one listed role.
- **Required roles:** you must have every listed role.
- **Excluded roles:** having any listed role prevents you from applying.

The form checks the roles on the Discord account you used to sign in. If you believe the result is wrong, contact staff through the official Discord server.

### After submission

The system prevents more than one active submission per form. An application that is pending or on hold remains active; wait for staff to complete the review before submitting again.

Staff can review answers and apply rubric scores. Approval requires at least **70/100**; applications below that threshold cannot be approved. Applicants cannot review or decide their own submissions. If the applicant is a staff member, approval is restricted to the locked Owner or a reviewer with an Admin role and every staff permission. A reviewer may place an application on hold while arranging a conversation. Applicants receive website notifications when an application is submitted and when staff record a decision; staff may optionally send a separate Discord direct message. Approval does not automatically assign a Discord role or guarantee an in-game position.

## Using the Staff Panel

The Staff Panel is available only to accounts with the required staff permissions. After signing in, open the account menu and choose **Staff Panel**.

### Overview

The overview displays the Discord community snapshot, recently active members, your assigned roles, pending application activity, and shortcuts to the tools available to your account. Staff pages automatically refresh their server-rendered data in the background about every 20 seconds and when the tab becomes active again; you do not need to reload the browser to see new server-side activity.

### Activity logs

Authorized staff can search and filter recorded actions. Export options use the active filters. Logs are intended for operational accountability; use them only for legitimate staff duties.

### Errors & incidents (full-permission access)

The Errors & Incidents page is available only to accounts holding every permission in the current Phoenix RP permission registry. It records supported browser runtime failures, unhandled promise rejections, root rendering failures, and same-origin API server errors. Each incident shows its timestamp, route, severity, source, occurrence count, and available actor information. Use **Copy incident + 60s activity** to copy a structured report with the recorded audit actions from the 60 seconds immediately before the latest occurrence. Credentials and secret-like values are redacted. The page is a diagnostic tool; it does not grant permission to inspect private account data.

### Application Center

Depending on your role permissions, you may be able to:

- View submitted applications.
- Review answers and record decisions.
- Edit application questions.
- Change allowed, required, and excluded Discord role rules.
- Manage application forms.

These capabilities are separate permissions. Not every staff member can perform every action.

### Roles and access

Authorized role managers can manage staff roles and assign website capabilities. Application capabilities include viewing submissions, reviewing applications, editing questions, changing eligibility, and managing forms.


### Manage Site Roles and Discord role sync

The owner can open **Staff → Settings → Manage Site Roles** to import supported Discord server roles, configure their Phoenix site permissions, and review imported role members. A full member/role directory scan can be started manually by the owner. The system also performs a scheduled scan approximately every 24 hours.

The directory scan is globally locked: only one full scan can run at a time, even if another staff member tries to start one. Discord rate limits are respected. When a member leaves the Discord server, their automatic Discord-derived Phoenix roles are removed; roles assigned manually by staff are kept. Role history records additions and removals, and restoration is an explicit staff action when Discord permissions allow it.

### Site configuration

The owner and authorized settings managers can update supported public-site content and navigation. Each configuration section has its own save action. Wait for the saved confirmation before leaving the page.

### Deployment Center

The Deployment Center is owner-only. It compares the production checkout with GitHub `main`, shows incoming changes, and queues the approved deployment. A deployment may briefly interrupt the site. After confirming an update, follow the live deployment status page until it reports completion.

You may not see every module described here. The menu and API enforce the permissions assigned to your account.

## Updates, maintenance, and missing pages

- **Changelog:** visit `/changelog` to read about recent application and website changes.
- **Maintenance:** during planned maintenance, visitors may see a temporary notice. Check the official Discord server for updates.
- **404 page:** if a link is incorrect or outdated, use the custom not-found page to return home or open this guide.
- **Join the server:** use the Discord and FiveM connection links shown on the homepage.

## Troubleshooting

### Discord login did not return to Phoenix RP

Complete the authorization in the same browser where you started. Make sure redirects are not blocked. If it repeats, sign out of Discord in that browser and try again. Never share your Discord password or authorization code.

### The account menu is missing

Refresh once after the page finishes loading. On mobile, tap your avatar/name in the bottom bar to open account actions. The three-line button opens site navigation, not account actions.

### I cannot submit an application

Check that the form is open, that you are signed in to the correct Discord account, and that you meet the displayed role requirements. If you already have a pending or on-hold submission, wait for staff review.

### Notifications do not appear

Check browser permission, device notification settings, focus/do-not-disturb mode, and the push settings on your Profile page.

### A staff tool says access is unavailable

Staff features are permission-controlled. Ask the owner to review your role if you believe you should have access. Do not use another person's account to bypass permissions.

## Getting help

For application eligibility, account access, and community questions, contact the team through the official Phoenix RP Discord server. For website and technical support, visit [sejed.dev](https://sejed.dev).
