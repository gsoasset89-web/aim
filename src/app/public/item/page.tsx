'use client';

import React, { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';

function PropertyTagView() {
    const searchParams = useSearchParams();
    
    const details = {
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
        <div className="min-h-screen bg-neutral-100 flex items-center justify-center p-4">
            <div className="w-full max-w-sm bg-white border-4 border-neutral-800 rounded-lg overflow-hidden font-sans text-black shadow-2xl">
                {/* Header Section */}
                <div className="bg-neutral-800 text-white p-3 flex items-center justify-between border-b-2 border-neutral-800">
                    <div className="bg-white rounded-full p-1 h-10 w-10 flex items-center justify-center flex-shrink-0 overflow-hidden">
                        <img src="https://picsum.photos/seed/baguio/40/40" alt="Official Logo" width={32} height={32} />
                    </div>
                    <div className="text-center flex-1 px-1">
                        <p className="text-[8px] font-bold leading-tight uppercase tracking-tight">Republic of the Philippines</p>
                        <p className="text-[8px] font-bold leading-tight uppercase tracking-tight">City of Baguio</p>
                        <p className="text-[8px] font-bold leading-tight uppercase tracking-tighter">General Services Office</p>
                    </div>
                    <div className="h-10 w-10 flex items-center justify-center flex-shrink-0 text-[10px] font-black italic">GSO</div>
                </div>

                {/* Title Section */}
                <div className="bg-red-600 text-white py-2 text-center border-b-2 border-neutral-800">
                    <h1 className="text-xl font-black tracking-widest italic uppercase">Property Tag</h1>
                </div>

                {/* Info Grid */}
                <div className="grid grid-cols-1 divide-y-2 divide-neutral-800">
                    <div className="p-3">
                        <span className="text-[9px] font-black uppercase block leading-none mb-1 text-neutral-500">Name of Article</span>
                        <span className="text-sm font-bold uppercase truncate block">{details.article}</span>
                    </div>
                    <div className="p-3">
                        <span className="text-[9px] font-black uppercase block leading-none mb-1 text-neutral-500">Brand / Model</span>
                        <span className="text-sm font-bold uppercase truncate block">{details.brand}</span>
                    </div>
                    <div className="grid grid-cols-2 divide-x-2 divide-neutral-800">
                        <div className="p-3">
                            <span className="text-[9px] font-black uppercase block leading-none mb-1 text-neutral-500">Serial No</span>
                            <span className="text-xs font-mono font-bold truncate block">{details.serial}</span>
                        </div>
                        <div className="p-3">
                            <span className="text-[9px] font-black uppercase block leading-none mb-1 text-neutral-500">Property No</span>
                            <span className="text-xs font-mono font-bold truncate block text-red-600">{details.prop}</span>
                        </div>
                    </div>
                    <div className="p-3 bg-neutral-50">
                        <span className="text-[9px] font-black uppercase block leading-none mb-1 text-neutral-500">Accountable Officer</span>
                        <span className="text-sm font-bold uppercase truncate block">{details.person}</span>
                    </div>
                    <div className="p-3">
                        <span className="text-[9px] font-black uppercase block leading-none mb-1 text-neutral-500">Responsibility Center</span>
                        <span className="text-sm font-bold uppercase truncate block">{details.office}</span>
                    </div>
                    <div className="grid grid-cols-2 divide-x-2 divide-neutral-800 bg-neutral-50/50">
                        <div className="p-3">
                            <span className="text-[9px] font-black uppercase block leading-none mb-1 text-neutral-500">Acquisition Date</span>
                            <span className="text-xs font-bold truncate block">{details.date}</span>
                        </div>
                        <div className="p-3">
                            <span className="text-[9px] font-black uppercase block leading-none mb-1 text-neutral-500">Acquisition Cost</span>
                            <span className="text-xs font-bold truncate block">PHP {details.amount}</span>
                        </div>
                    </div>
                </div>

                {/* Footer Section */}
                <div className="bg-neutral-800 text-white p-2.5 text-center">
                    <p className="text-[9px] font-black tracking-tighter uppercase italic">
                        TAMPERING THIS STICKER IS PUNISHABLE BY LAW
                    </p>
                </div>
            </div>
        </div>
    );
}

export default function PublicItemPage() {
    return (
        <Suspense fallback={
            <div className="min-h-screen flex items-center justify-center bg-neutral-100">
                <div className="flex flex-col items-center gap-2">
                    <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full" />
                    <p className="text-sm font-medium text-neutral-500 uppercase tracking-widest">Loading Tag...</p>
                </div>
            </div>
        }>
            <PropertyTagView />
        </Suspense>
    );
}