import { describe, expect, it } from 'vitest';

import { getRoleQuickStart, resolvePageHelp } from './help-content';
import { getTourSteps } from './tour-steps';

const FORBIDDEN_OPERATOR_TERMS = /\b(harga|invoice|dp|rupiah|diskon|quotation|keuangan|tagihan)\b/i;

describe('help-content', () => {
  it.each([
    '/dashboard',
    '/clients',
    '/vendors',
    '/inquiries',
    '/inquiries/123',
    '/bookings',
    '/packages',
    '/packages/approvals',
    '/marketing',
    '/scheduling',
    '/events',
    '/events/123',
    '/invoices',
    '/reports',
    '/notifications',
    '/akun',
  ])('menyediakan panduan valid untuk rute %s', (path) => {
    const guide = resolvePageHelp(path, 'owner', 'all');
    expect(guide.title.length).toBeGreaterThan(3);
    expect(guide.steps.length).toBeGreaterThanOrEqual(2);
    expect(guide.rules.length).toBeGreaterThanOrEqual(1);
  });

  it('menjaga panduan Operator bebas dari istilah komersial dan finansial (K17 & RBAC)', () => {
    const operatorRoutes = [
      '/dashboard',
      '/scheduling',
      '/events',
      '/events/evt-1',
      '/notifications',
      '/akun',
    ];
    for (const path of operatorRoutes) {
      const guide = resolvePageHelp(path, 'operator', 'own_assignments');
      const combined = [guide.title, guide.summary, ...guide.steps, ...guide.rules].join(' ');
      expect(combined).not.toMatch(FORBIDDEN_OPERATOR_TERMS);
    }

    const quick = getRoleQuickStart('operator', 'own_assignments');
    const quickCombined = [quick.heading, quick.subtitle, ...quick.steps].join(' ');
    expect(quickCombined).not.toMatch(FORBIDDEN_OPERATOR_TERMS);

    const tourSteps = getTourSteps('operator', 'own_assignments');
    expect(tourSteps.length).toBeGreaterThanOrEqual(5);
    const tourCombined = tourSteps
      .map((s) => `${s.title} ${s.description} ${s.tip ?? ''}`)
      .join(' ');
    expect(tourCombined).not.toMatch(FORBIDDEN_OPERATOR_TERMS);
  });
});
