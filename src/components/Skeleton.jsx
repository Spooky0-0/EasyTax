import React from 'react';

export function CardSkeleton() {
  return (
    <div className="bg-zinc-900 border border-zinc-850 rounded-lg p-6 space-y-4 animate-pulse">
      <div className="flex justify-between items-center">
        <div className="h-4 w-1/3 bg-zinc-800 rounded"></div>
        <div className="h-4 w-12 bg-zinc-800 rounded"></div>
      </div>
      <div className="space-y-2.5">
        <div className="h-8 w-2/3 bg-zinc-850 rounded"></div>
        <div className="h-3 w-1/2 bg-zinc-850 rounded"></div>
      </div>
      <div className="h-10 w-full bg-zinc-800 rounded pt-2"></div>
    </div>
  );
}

export function TableSkeleton() {
  return (
    <div className="bg-zinc-900 border border-zinc-850 rounded-lg p-6 space-y-4 animate-pulse">
      <div className="flex justify-between items-center">
        <div className="h-4 w-32 bg-zinc-800 rounded"></div>
        <div className="h-4 w-40 bg-zinc-800 rounded"></div>
      </div>
      <div className="space-y-3 pt-3">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="flex justify-between items-center py-2 border-b border-zinc-850/40">
            <div className="h-3 w-20 bg-zinc-850 rounded"></div>
            <div className="h-3 w-1/2 bg-zinc-850 rounded"></div>
            <div className="h-3 w-16 bg-zinc-850 rounded"></div>
            <div className="h-3 w-24 bg-zinc-850 rounded"></div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function DashboardSkeleton() {
  return (
    <div className="space-y-8 py-4">
      {/* Header controls skeleton */}
      <div className="flex justify-between items-center pb-6 border-b border-zinc-850 animate-pulse">
        <div className="space-y-2 w-1/3">
          <div className="h-3 w-20 bg-zinc-800 rounded"></div>
          <div className="h-6 w-48 bg-zinc-800 rounded"></div>
        </div>
        <div className="h-8 w-32 bg-zinc-800 rounded"></div>
      </div>

      {/* Health metrics skeleton */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="bg-zinc-900 border border-zinc-850 rounded-lg p-5 space-y-3 animate-pulse">
            <div className="flex justify-between">
              <div className="h-3 w-16 bg-zinc-800 rounded"></div>
              <div className="h-4 w-4 bg-zinc-800 rounded"></div>
            </div>
            <div className="h-7 w-28 bg-zinc-850 rounded"></div>
            <div className="h-2 w-full bg-zinc-850 rounded"></div>
          </div>
        ))}
      </div>

      {/* Content Split skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2">
          <TableSkeleton />
        </div>
        <div>
          <CardSkeleton />
        </div>
      </div>
    </div>
  );
}
