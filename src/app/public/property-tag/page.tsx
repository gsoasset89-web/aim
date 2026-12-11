'use client';

import React, { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Image from 'next/image';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { ShieldAlert, Info, Loader2 } from 'lucide-react';

function PropertyTagContent() {
  const searchParams = useSearchParams();

  const data = {
    article: searchParams.get('article') || 'N/A',
    brand: searchParams.get('brand') || 'N/A',
    serial: searchParams.get('serial') || 'N/A',
    prop: searchParams.get('prop') || 'N/A',
    person: searchParams.get('person') || 'N/A',
    office: searchParams.get('office') || 'GENERAL SERVICES OFFICE',
    par: searchParams.get('par') || 'N/A',
    date: searchParams.get('date') || 'N/A',
    amount: searchParams.get('amount') || '0.00',
  };

  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
      <Card className="w-full max-w-[450px] bg-white border-2 border-slate-300 shadow-2xl overflow-hidden font-sans">
        <div className="bg-white p-4 flex flex-col items-center border-b-2 border-slate-200">
          <div className="flex items-center gap-3 w-full justify-center mb-2">
            <Image src="/images/gso_logo.png" alt="Logo" width={45} height={45} className="object-contain" />
            <div className="text-center">
              <p className="text-[10px] font-bold leading-tight uppercase tracking-tight">Republic of the Philippines</p>
              <p className="text-[11px] font-extrabold leading-tight uppercase">City of Baguio</p>
              <p className="text-[9px] font-medium leading-tight text-slate-600">General Services Office</p>
            </div>
          </div>
          <div className="w-full bg-red-600 text-white text-center py-1 font-black text-lg tracking-widest mt-1 italic">
            PROPERTY TAG
          </div>
        </div>

        <CardContent className="p-0">
          <div className="divide-y divide-slate-200">
            <DetailRow label="NAME OF ARTICLE" value={data.article} />
            <DetailRow label="BRAND/MODEL" value={data.brand} />
            <DetailRow label="SERIAL NUMBER" value={data.serial} />
            <DetailRow label="PROPERTY NUMBER" value={data.prop} />
            <DetailRow label="ACCOUNTABLE PERSON" value={data.person} />
            <DetailRow label="RESPONSIBILITY CENTER" value={data.office} />
            <div className="grid grid-cols-2 divide-x divide-slate-200">
               <DetailRow label="ICS / PAR #" value={data.par} />
               <DetailRow label="ACQ. DATE" value={data.date} />
            </div>
            <DetailRow label="ACQUISITION COST" value={`₱${Number(data.amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}`} highlighted />
          </div>

          <div className="p-4 bg-slate-50">
            <div className="flex items-start gap-3 p-3 bg-red-50 border border-red-200 rounded-md">
              <ShieldAlert className="h-5 w-5 text-red-600 shrink-0 mt-0.5" />
              <p className="text-[10px] font-bold text-red-800 leading-tight uppercase italic">
                WARNING: Removal or tampering of this tag is strictly prohibited and is punishable by administrative sanctions.
              </p>
            </div>
          </div>
        </CardContent>

        <div className="bg-slate-800 text-white p-3 flex justify-between items-center">
           <div className="flex items-center gap-2">
              <div className="h-2 w-2 rounded-full bg-green-500 animate-pulse" />
              <span className="text-[10px] font-bold tracking-tighter uppercase">Verified Registry Record</span>
           </div>
           <span className="text-[9px] font-medium opacity-70">A.I.M Secure Protocol v2.0</span>
        </div>
      </Card>
    </div>
  );
}

function DetailRow({ label, value, highlighted = false }: { label: string; value: string; highlighted?: boolean }) {
  return (
    <div className="px-4 py-2.5 flex flex-col">
      <span className="text-[9px] font-bold text-slate-500 uppercase tracking-tight mb-0.5">{label}</span>
      <span className={cn(
        "text-sm font-bold uppercase truncate",
        highlighted ? "text-red-700 text-lg" : "text-slate-900"
      )}>
        {value || 'N/A'}
      </span>
    </div>
  );
}

export default function PropertyTagPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center bg-slate-100"><Loader2 className="h-10 w-10 animate-spin text-primary" /></div>}>
      <PropertyTagContent />
    </Suspense>
  );
}
