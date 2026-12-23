'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { PlusIcon, Trash2Icon } from 'lucide-react';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';

import { activityHistoryKeys } from '@/components/common/activity-history-section';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { addonListQuery, packageListQuery, promotionListQuery } from '@/features/packages/api';
import { useCan, useCapability } from '@/lib/auth';
import { formatRupiah } from '@/lib/format';

import {
  createQuotation,
  createQuotationVersion,
  discountPolicyQuery,
  type Quotation,
  quotationKeys,
} from './api';

interface AdditionalServiceDraft {
  id: string;
  description: string;
  qty: string;
  unitPrice: string;
}

function calcDiscount(
  base: number,
  type: 'percentage' | 'nominal',
  value: number,
  cap?: number | null,
): number {
  if (base <= 0 || value <= 0 || Number.isNaN(value)) return 0;
  const raw = type === 'percentage' ? Math.round((base * value) / 100) : Math.round(value);
  const capped = cap !== undefined && cap !== null ? Math.min(raw, cap) : raw;
  return Math.max(0, Math.min(base, capped));
}

export function QuotationBuilderDialog({
  inquiryId,
  existingQuotation,
  defaultPackageVersionId,
  trigger,
}: {
  inquiryId: string;
  existingQuotation?: Quotation;
  defaultPackageVersionId?: string;
  trigger: React.ReactNode;
}) {
  const queryClient = useQueryClient();
  const canApproveAction = useCan('packages', 'A');
  const canApproveCap = useCapability('packages:approve_change');
  const isOwner = canApproveAction || canApproveCap;
  const [open, setOpen] = useState(false);

  const activeVersion =
    existingQuotation?.versions.find((v) => v.isActive) ?? existingQuotation?.versions[0];

  const [packageVersionId, setPackageVersionId] = useState(
    activeVersion?.packageVersionId ?? defaultPackageVersionId ?? '',
  );
  const [selectedAddons, setSelectedAddons] = useState<Record<string, string>>(() => {
    const map: Record<string, string> = {};
    for (const item of activeVersion?.items ?? []) {
      if (item.itemType === 'addon' && item.refId) {
        map[item.refId] = String(item.qty);
      }
    }
    return map;
  });
  const [extraServices, setExtraServices] = useState<AdditionalServiceDraft[]>(() =>
    (activeVersion?.items ?? [])
      .filter((item) => item.itemType === 'additional_service')
      .map((item) => ({
        id: item.id,
        description: item.description,
        qty: String(item.qty),
        unitPrice: String(item.unitPrice ?? 0),
      })),
  );
  const [promotionId, setPromotionId] = useState(activeVersion?.promotionId ?? '');
  const [manualDiscountType, setManualDiscountType] = useState<'' | 'percentage' | 'nominal'>(
    (activeVersion?.manualDiscountType as '' | 'percentage' | 'nominal' | null) ?? '',
  );
  const [manualDiscountValue, setManualDiscountValue] = useState(
    activeVersion?.manualDiscountValue !== null && activeVersion?.manualDiscountValue !== undefined
      ? String(activeVersion.manualDiscountValue)
      : '',
  );
  const [validUntil, setValidUntil] = useState(existingQuotation?.validUntil ?? '');
  const [notes, setNotes] = useState(existingQuotation?.notes ?? '');

  const packages = useQuery({
    ...packageListQuery({ page: 1, limit: 100, status: 'Published' }),
    enabled: open,
  });

  const selectedPackage = useMemo(
    () =>
      (packages.data?.items ?? []).find((pkg) => pkg.currentVersion?.id === packageVersionId) ??
      null,
    [packages.data, packageVersionId],
  );

  const addons = useQuery({
    ...addonListQuery({
      page: 1,
      limit: 100,
      publishedOnly: true,
      ...(selectedPackage ? { packageId: selectedPackage.id } : {}),
    }),
    enabled: open,
  });

  const promotions = useQuery({
    ...promotionListQuery({
      page: 1,
      limit: 50,
      activeOnly: true,
      ...(selectedPackage ? { packageId: selectedPackage.id } : {}),
    }),
    enabled: open,
  });

  const discountPolicy = useQuery({
    ...discountPolicyQuery,
    enabled: open,
  });

  const preview = useMemo(() => {
    const pkgPrice = selectedPackage?.currentVersion?.publicPrice ?? 0;
    const addonTotal = (addons.data?.items ?? []).reduce((sum, addon) => {
      const qtyRaw = selectedAddons[addon.id];
      if (!qtyRaw) return sum;
      const qty = Number(qtyRaw);
      if (Number.isNaN(qty) || qty <= 0) return sum;
      return sum + Math.round(qty * (addon.unitPrice ?? 0));
    }, 0);
    const serviceTotal = extraServices.reduce((sum, svc) => {
      const qty = Number(svc.qty);
      const price = Number(svc.unitPrice);
      if (
        !svc.description.trim() ||
        Number.isNaN(qty) ||
        Number.isNaN(price) ||
        qty <= 0 ||
        price < 0
      ) {
        return sum;
      }
      return sum + Math.round(qty * price);
    }, 0);
    const subtotal = pkgPrice + addonTotal + serviceTotal;

    const selectedPromo =
      (promotions.data?.items ?? []).find((promo) => promo.id === promotionId) ?? null;
    const promoDiscount =
      selectedPromo && selectedPromo.discountValue !== null
        ? calcDiscount(
            subtotal,
            selectedPromo.discountType,
            selectedPromo.discountValue,
            selectedPromo.maxDiscountCap,
          )
        : 0;

    const afterPromo = Math.max(0, subtotal - promoDiscount);
    const manualVal = Number(manualDiscountValue);
    const manualDiscount =
      manualDiscountType && manualDiscountValue && !Number.isNaN(manualVal) && manualVal > 0
        ? calcDiscount(afterPromo, manualDiscountType, manualVal)
        : 0;
    const grandTotal = Math.max(0, afterPromo - manualDiscount);

    let needsApproval = false;
    if (manualDiscount > 0 && !isOwner) {
      const policy = discountPolicy.data;
      if (!policy) {
        needsApproval = true;
      } else {
        if (promoDiscount > 0 && !policy.allowStackingPromoAndManual) needsApproval = true;
        if (policy.minSubtotalForDiscount !== null && subtotal < policy.minSubtotalForDiscount) {
          needsApproval = true;
        }
        if (policy.adminMaxDiscountPercent === null && policy.adminMaxDiscountNominal === null) {
          needsApproval = true;
        }
        if (policy.adminMaxDiscountPercent !== null) {
          const effectivePct = subtotal > 0 ? (manualDiscount / subtotal) * 100 : 0;
          const inputPct = manualDiscountType === 'percentage' ? manualVal : effectivePct;
          if (
            inputPct > policy.adminMaxDiscountPercent ||
            effectivePct > policy.adminMaxDiscountPercent
          ) {
            needsApproval = true;
          }
        }
        if (
          policy.adminMaxDiscountNominal !== null &&
          manualDiscount > policy.adminMaxDiscountNominal
        ) {
          needsApproval = true;
        }
      }
    }

    return { subtotal, promoDiscount, manualDiscount, grandTotal, needsApproval };
  }, [
    selectedPackage,
    addons.data,
    selectedAddons,
    extraServices,
    promotions.data,
    promotionId,
    manualDiscountType,
    manualDiscountValue,
    discountPolicy.data,
    isOwner,
  ]);

  const mutation = useMutation({
    mutationFn: async () => {
      if (!packageVersionId) {
        throw new Error('Pilih paket Published terlebih dahulu');
      }
      const addonPayload = Object.entries(selectedAddons)
        .filter(([, qty]) => Number(qty) > 0)
        .map(([addonId, qty]) => ({ addonId, qty: Number(qty) }));
      const servicePayload = extraServices
        .filter((svc) => svc.description.trim().length > 0)
        .map((svc) => ({
          description: svc.description.trim(),
          qty: Number(svc.qty) || 1,
          unitPrice: Math.round(Number(svc.unitPrice) || 0),
        }));
      const body = {
        packageVersionId,
        addons: addonPayload,
        additionalServices: servicePayload,
        promotionId: promotionId || null,
        manualDiscountType: manualDiscountType || null,
        manualDiscountValue:
          manualDiscountType && manualDiscountValue ? Number(manualDiscountValue) : null,
        validUntil: validUntil || null,
        notes: notes.trim() || null,
      };
      return existingQuotation
        ? createQuotationVersion(existingQuotation.id, body)
        : createQuotation(inquiryId, body);
    },
    onSuccess: async (result) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: quotationKeys.all }),
        queryClient.invalidateQueries({ queryKey: activityHistoryKeys.all }),
      ]);
      toast.success(
        result.status === 'Pending Discount Approval'
          ? 'Quotation disimpan dan menunggu persetujuan diskon Owner'
          : existingQuotation
            ? 'Revisi quotation berhasil dibuat'
            : 'Quotation berhasil dibuat',
      );
      setOpen(false);
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Gagal menyimpan quotation');
    },
  });

  const toggleAddon = (addonId: string) => {
    setSelectedAddons((prev) => {
      if (prev[addonId]) {
        return Object.fromEntries(Object.entries(prev).filter(([key]) => key !== addonId));
      }
      return { ...prev, [addonId]: '1' };
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {existingQuotation
              ? `Buat revisi quotation · ${existingQuotation.code}`
              : 'Buat quotation baru'}
          </DialogTitle>
          <DialogDescription>
            Hanya paket dan add-on berstatus Published yang dapat digunakan. Harga dan komposisi
            akan disimpan sebagai snapshot versi penawaran.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 py-1">
          <div className="grid gap-1.5">
            <Label htmlFor="quo-package">Paket utama (Published) *</Label>
            <select
              id="quo-package"
              className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm"
              value={packageVersionId}
              onChange={(e) => {
                setPackageVersionId(e.target.value);
                setPromotionId('');
              }}
            >
              <option value="">-- Pilih paket --</option>
              {(packages.data?.items ?? []).map((pkg) =>
                pkg.currentVersion ? (
                  <option key={pkg.currentVersion.id} value={pkg.currentVersion.id}>
                    {pkg.code} · {pkg.name} (v{pkg.currentVersion.versionNo} ·{' '}
                    {formatRupiah(pkg.currentVersion.publicPrice)})
                  </option>
                ) : null,
              )}
            </select>
          </div>

          <div className="grid gap-2">
            <Label>Add-on opsional (Published)</Label>
            {(addons.data?.items ?? []).length === 0 ? (
              <p className="text-xs text-muted-foreground">
                Tidak ada add-on Published yang tersedia.
              </p>
            ) : (
              <div className="grid max-h-48 gap-2 overflow-y-auto rounded-lg border border-border p-2.5">
                {(addons.data?.items ?? []).map((addon) => {
                  const checked = Boolean(selectedAddons[addon.id]);
                  return (
                    <div
                      key={addon.id}
                      className="flex flex-wrap items-center justify-between gap-2 text-sm"
                    >
                      <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-2">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => {
                            toggleAddon(addon.id);
                          }}
                          className="size-4 accent-primary"
                        />
                        <span className="truncate font-medium">{addon.name}</span>
                        <span className="text-xs text-muted-foreground">
                          ({formatRupiah(addon.unitPrice)})
                        </span>
                      </label>
                      {checked ? (
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs text-muted-foreground">Qty</span>
                          <Input
                            type="number"
                            min={1}
                            step="1"
                            className="h-7 w-16 text-right text-xs"
                            value={selectedAddons[addon.id] ?? '1'}
                            onChange={(e) => {
                              const val = e.target.value;
                              setSelectedAddons((prev) => ({ ...prev, [addon.id]: val }));
                            }}
                          />
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="grid gap-2">
            <div className="flex items-center justify-between">
              <Label>Layanan tambahan khusus (opsional)</Label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-7 gap-1 text-xs"
                onClick={() => {
                  setExtraServices((prev) => [
                    ...prev,
                    { id: crypto.randomUUID(), description: '', qty: '1', unitPrice: '0' },
                  ]);
                }}
              >
                <PlusIcon className="size-3.5" aria-hidden="true" />
                Tambah baris
              </Button>
            </div>
            {extraServices.map((svc, idx) => (
              <div key={svc.id} className="grid grid-cols-12 items-center gap-2">
                <Input
                  placeholder="Deskripsi layanan (mis. Transport luar kota)"
                  className="col-span-6 h-8 text-xs"
                  value={svc.description}
                  onChange={(e) => {
                    const val = e.target.value;
                    setExtraServices((prev) =>
                      prev.map((row, i) => (i === idx ? { ...row, description: val } : row)),
                    );
                  }}
                />
                <Input
                  type="number"
                  min={1}
                  placeholder="Qty"
                  className="col-span-2 h-8 text-xs"
                  value={svc.qty}
                  onChange={(e) => {
                    const val = e.target.value;
                    setExtraServices((prev) =>
                      prev.map((row, i) => (i === idx ? { ...row, qty: val } : row)),
                    );
                  }}
                />
                <Input
                  type="number"
                  min={0}
                  placeholder="Harga (Rp)"
                  className="col-span-3 h-8 text-xs"
                  value={svc.unitPrice}
                  onChange={(e) => {
                    const val = e.target.value;
                    setExtraServices((prev) =>
                      prev.map((row, i) => (i === idx ? { ...row, unitPrice: val } : row)),
                    );
                  }}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  className="col-span-1"
                  onClick={() => {
                    setExtraServices((prev) => prev.filter((_, i) => i !== idx));
                  }}
                >
                  <Trash2Icon className="size-3.5 text-muted-foreground" aria-hidden="true" />
                </Button>
              </div>
            ))}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <Label htmlFor="quo-promo">Promosi aktif (opsional)</Label>
              <select
                id="quo-promo"
                className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm"
                value={promotionId}
                onChange={(e) => {
                  setPromotionId(e.target.value);
                }}
              >
                <option value="">-- Tanpa promosi --</option>
                {(promotions.data?.items ?? []).map((promo) => (
                  <option key={promo.id} value={promo.id}>
                    {promo.code} · {promo.name} (
                    {promo.discountType === 'percentage'
                      ? `${String(promo.discountValue ?? 0)}%`
                      : formatRupiah(promo.discountValue)}
                    )
                  </option>
                ))}
              </select>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="quo-valid-until">Berlaku hingga (opsional)</Label>
              <Input
                id="quo-valid-until"
                type="date"
                value={validUntil}
                onChange={(e) => {
                  setValidUntil(e.target.value);
                }}
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <Label htmlFor="quo-disc-type">Diskon manual (opsional)</Label>
              <select
                id="quo-disc-type"
                className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm"
                value={manualDiscountType}
                onChange={(e) => {
                  const val = e.target.value as '' | 'percentage' | 'nominal';
                  setManualDiscountType(val);
                  if (!val) setManualDiscountValue('');
                }}
              >
                <option value="">-- Tidak ada diskon manual --</option>
                <option value="percentage">Persentase (%)</option>
                <option value="nominal">Nominal Rupiah (Rp)</option>
              </select>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="quo-disc-val">
                Nilai diskon {manualDiscountType === 'percentage' ? '(%)' : '(Rp)'}
              </Label>
              <Input
                id="quo-disc-val"
                type="number"
                min={0}
                step={manualDiscountType === 'percentage' ? '0.5' : '1000'}
                disabled={!manualDiscountType}
                value={manualDiscountValue}
                onChange={(e) => {
                  setManualDiscountValue(e.target.value);
                }}
              />
            </div>
          </div>

          <div className="grid gap-1.5">
            <Label htmlFor="quo-notes">Catatan penawaran (opsional)</Label>
            <Textarea
              id="quo-notes"
              rows={2}
              value={notes}
              onChange={(e) => {
                setNotes(e.target.value);
              }}
              placeholder="Catatan tambahan untuk klien atau internal..."
            />
          </div>

          <div className="rounded-lg border border-border bg-muted/40 p-3 text-sm">
            <div className="flex justify-between text-muted-foreground">
              <span>Subtotal</span>
              <span className="tabular-nums">{formatRupiah(preview.subtotal)}</span>
            </div>
            {preview.promoDiscount > 0 ? (
              <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
                <span>Potongan promosi</span>
                <span className="tabular-nums">- {formatRupiah(preview.promoDiscount)}</span>
              </div>
            ) : null}
            {preview.manualDiscount > 0 ? (
              <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
                <span>Diskon manual</span>
                <span className="tabular-nums">- {formatRupiah(preview.manualDiscount)}</span>
              </div>
            ) : null}
            <div className="mt-2 flex justify-between border-t border-border pt-2 font-semibold">
              <span>Total Penawaran (Grand Total)</span>
              <span className="tabular-nums">{formatRupiah(preview.grandTotal)}</span>
            </div>
            {preview.needsApproval ? (
              <p className="mt-2 rounded-md bg-amber-500/15 px-2.5 py-1.5 text-xs text-amber-800 dark:text-amber-200">
                Diskon manual melebihi batas kebijakan Admin (atau kebijakan belum diatur).
                Quotation akan masuk status <strong>Menunggu Approval Diskon</strong> dari Owner
                sebelum dapat dikirim ke klien.
              </p>
            ) : null}
          </div>
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setOpen(false);
            }}
          >
            Batal
          </Button>
          <Button
            type="button"
            disabled={mutation.isPending || !packageVersionId}
            onClick={() => {
              mutation.mutate();
            }}
          >
            {mutation.isPending
              ? 'Menyimpan…'
              : existingQuotation
                ? 'Simpan revisi'
                : 'Buat quotation'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
