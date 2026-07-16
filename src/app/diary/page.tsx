'use client';

import { useState, useEffect, useCallback } from 'react';
import { BookOpen, Trash2 } from 'lucide-react';
import ObservationForm from '@/components/ObservationForm';
import ObservationCard from '@/components/ObservationCard';
import { addObservation, updateObservationWithAnalysis, getObservations, getDemoObservations } from '@/lib/storage';
import type { Observation, AnalyzeResponse } from '@/types';

export default function DiaryPage() {
  const [observations, setObservations] = useState<Observation[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [loaded, setLoaded] = useState(false);

  // 初始化：加载已有观察或演示数据
  useEffect(() => {
    const existing = getObservations();
    if (existing.length > 0) {
      setObservations(existing);
    } else {
      // 首次访问：加载两条演示记录
      const demos = getDemoObservations();
      setObservations(demos);
    }
    setLoaded(true);
  }, []);

  // 提交新观察
  const handleSubmit = useCallback(async (content: string) => {
    setIsProcessing(true);

    // 添加到本地存储
    const obs = addObservation(content);
    setObservations(prev => [obs, ...prev]);

    // 获取之前的观察摘要（给 AI 做上下文）
    const previousSummaries = observations
      .filter(o => o.aiAnalysis?.summary)
      .map(o => o.aiAnalysis!.summary)
      .slice(0, 5);

    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content,
          previousObservations: previousSummaries,
        }),
      });

      const data: AnalyzeResponse = await res.json();

      if (data.error) {
        console.warn('Analysis warning:', data.error);
      }

      // 更新本地存储
      updateObservationWithAnalysis(obs.id, data.analysis);

      // 更新 UI
      setObservations(prev =>
        prev.map(o =>
          o.id === obs.id
            ? { ...o, aiAnalysis: data.analysis, isAnalyzing: false }
            : o
        )
      );
    } catch (err) {
      console.error('Failed to analyze:', err);
      setObservations(prev =>
        prev.map(o =>
          o.id === obs.id
            ? { ...o, isAnalyzing: false }
            : o
        )
      );
    } finally {
      setIsProcessing(false);
    }
  }, [observations]);

  // 清空演示数据
  const handleClearDemos = () => {
    setObservations([]);
    localStorage.removeItem('star-sprout-data');
  };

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
          <BookOpen className="w-6 h-6 text-amber-500" />
          <h1 className="text-2xl font-bold text-stone-900">观察日记</h1>
        </div>

        {observations.length > 0 && (
          <button
            onClick={handleClearDemos}
            className="flex items-center gap-1 text-xs text-stone-400 hover:text-red-500 transition-colors"
            type="button"
          >
            <Trash2 className="w-3 h-3" />
            清空
          </button>
        )}
      </div>

      {/* 说明卡片 */}
      {observations.length <= 2 && (
        <div className="bg-blue-50 rounded-2xl border border-blue-100 p-3 mb-6">
          <p className="text-sm text-blue-700">写下孩子今天让你觉得特别的事。不用判断——只描述你看到的。</p>
        </div>
      )}

      {/* 输入区域 */}
      <div className="mb-8">
        <ObservationForm onSubmit={handleSubmit} isProcessing={isProcessing} />
      </div>

      {/* 观察列表 */}
      <div className="space-y-4">
        <h2 className="text-sm font-medium text-stone-400 flex items-center gap-2">
          <span>📋</span>
          历史记录（{observations.length}）
        </h2>

        {observations.length === 0 && (
          <div className="text-center py-16">
            <BookOpen className="w-12 h-12 text-stone-200 mx-auto mb-4" />
            <p className="text-stone-400">还没有记录。在上方写下第一条吧。</p>
          </div>
        )}

        {observations.map(obs => (
          <ObservationCard key={obs.id} observation={obs} />
        ))}
      </div>
    </div>
  );
}
