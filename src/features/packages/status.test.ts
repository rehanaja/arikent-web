import { describe, expect, it } from 'vitest';

import {
  ADDON_PRICING_UNIT_LABELS,
  ADDON_SCOPE_LABELS,
  APPROVAL_TARGET_LABELS,
  approvalStatusMeta,
  packageStatusMeta,
  promotionStatusMeta,
  quotationStatusMeta,
} from './status';

describe('package lifecycle, promotion, quotation & approval status metadata', () => {
  it('memetakan seluruh status lifecycle paket dengan tone yang sesuai', () => {
    expect(packageStatusMeta('Draft')).toEqual({ tone: 'neutral', label: 'Draft' });
    expect(packageStatusMeta('Pending Approval')).toEqual({
      tone: 'warning',
      label: 'Menunggu Approval',
    });
    expect(packageStatusMeta('Published')).toEqual({ tone: 'success', label: 'Published' });
    expect(packageStatusMeta('Inactive')).toEqual({ tone: 'info', label: 'Nonaktif' });
    expect(packageStatusMeta('Archived')).toEqual({ tone: 'neutral', label: 'Diarsipkan' });
  });

  it('memetakan seluruh status approval dengan tone yang sesuai', () => {
    expect(approvalStatusMeta('Pending').tone).toBe('warning');
    expect(approvalStatusMeta('Revision Required').tone).toBe('info');
    expect(approvalStatusMeta('Approved').tone).toBe('success');
    expect(approvalStatusMeta('Rejected').tone).toBe('error');
    expect(approvalStatusMeta('Withdrawn').tone).toBe('neutral');
    expect(APPROVAL_TARGET_LABELS.promotion).toBe('Persetujuan Promosi Komersial');
  });

  it('memetakan status promosi dan quotation dengan tone yang sesuai', () => {
    expect(promotionStatusMeta('Active')).toEqual({ tone: 'success', label: 'Aktif' });
    expect(promotionStatusMeta('Scheduled').tone).toBe('info');
    expect(promotionStatusMeta('Pending Approval').tone).toBe('warning');
    expect(quotationStatusMeta('Pending Discount Approval').tone).toBe('warning');
    expect(quotationStatusMeta('Sent').tone).toBe('info');
    expect(quotationStatusMeta('Accepted').tone).toBe('success');
    expect(quotationStatusMeta('Cancelled').tone).toBe('error');
  });

  it('menyediakan label satuan dan cakupan add-on dalam Bahasa Indonesia', () => {
    expect(ADDON_PRICING_UNIT_LABELS.per_hour).toBe('Per Jam');
    expect(ADDON_SCOPE_LABELS.global).toBe('Semua Paket');
  });
});
