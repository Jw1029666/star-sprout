'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Lightbulb, ArrowLeft } from 'lucide-react';
import InsightPanel from '@/components/InsightPanel';
import { getObservations, getDemoObservations } from '@/lib/storage';
import type { Observation } from '@/types';

export default function InsightsPage() {
  const [observations, setObservations] = useState<Observation[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const existing = getObservations();
    if (existing.length > 0) {
      setObservations(existing);
    } else {
      // 加载演示数据
      const demos = getDemoObservations();
      setObservations(demos);
    }
    setLoaded(true);
  }, []);

  if (!loaded) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <div className="animate-pulse text-stone-400">加载中…</div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-6 sm:py-10">
      {/* 页头 */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <Lightbulb className="w-6 h-6 text-amber-500" />
          <h1 className="text-2xl font-bold text-stone-900">可能性地图</h1>
        </div>

        <Link
          href="/diary"
          className="flex items-center gap-1 text-sm text-stone-400 hover:text-amber-600 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          返回日记
        </Link>
      </div>

      {/* 状态说明 */}
      <div className="bg-amber-50 rounded-2xl border border-amber-100 p-3 mb-6">
        <p className="text-sm text-amber-700">这不是评估报告，只是可能性线索。可能对，也可能不对。</p>
      </div>

      {/* 主面板 */}
      <InsightPanel observations={observations} />

      {/* 底部引导 */}
      {observations.length < 3 && (
        <div className="mt-8 text-center">
          <Link
            href="/diary"
            className="inline-flex items-center gap-2 px-4 py-2 bg-amber-500 text-white rounded-full text-sm font-medium
                       hover:bg-amber-600 transition-all"
          >
            继续记录
          </Link>
        </div>
      )}
    </div>
  );
}
