'use client';

import { Shield, AlertTriangle, CheckCircle2, Info } from 'lucide-react';

interface SafetyAnalysis {
  safetyScore: number;
  trustLevel: 'HIGH' | 'MEDIUM' | 'LOW' | 'SUSPICIOUS';
  flags: string[];
  recommendations: string[];
  reasoning: string;
}

interface Props {
  analysis: SafetyAnalysis;
}

const TRUST_CONFIG = {
  HIGH: {
    color: 'text-green-700',
    bg: 'bg-green-50',
    border: 'border-green-200',
    icon: CheckCircle2,
    iconColor: 'text-green-600',
    label: 'Trusted Listing',
  },
  MEDIUM: {
    color: 'text-amber-700',
    bg: 'bg-amber-50',
    border: 'border-amber-200',
    icon: Shield,
    iconColor: 'text-amber-600',
    label: 'Moderate Trust',
  },
  LOW: {
    color: 'text-orange-700',
    bg: 'bg-orange-50',
    border: 'border-orange-200',
    icon: AlertTriangle,
    iconColor: 'text-orange-600',
    label: 'Low Trust',
  },
  SUSPICIOUS: {
    color: 'text-red-700',
    bg: 'bg-red-50',
    border: 'border-red-200',
    icon: AlertTriangle,
    iconColor: 'text-red-600',
    label: '⚠️ Suspicious',
  },
};

export default function SafetyBadge({ analysis }: Props) {
  const config = TRUST_CONFIG[analysis.trustLevel] || TRUST_CONFIG.MEDIUM;
  const Icon = config.icon;

  return (
    <div className={`rounded-xl border p-4 ${config.bg} ${config.border}`}>
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Icon className={`w-5 h-5 ${config.iconColor}`} />
          <span className={`font-semibold text-sm ${config.color}`}>{config.label}</span>
        </div>
        <div className={`text-2xl font-extrabold ${config.color}`}>{analysis.safetyScore}%</div>
      </div>

      {/* Score bar */}
      <div className="h-2 bg-white/60 rounded-full mb-3 overflow-hidden">
        <div
          className={`h-full rounded-full transition-all ${
            analysis.safetyScore >= 80 ? 'bg-green-500' :
            analysis.safetyScore >= 60 ? 'bg-amber-500' :
            analysis.safetyScore >= 40 ? 'bg-orange-500' :
            'bg-red-500'
          }`}
          style={{ width: `${analysis.safetyScore}%` }}
        />
      </div>

      {/* Reasoning */}
      <p className={`text-xs mb-3 leading-relaxed ${config.color}`}>{analysis.reasoning}</p>

      {/* Flags */}
      {analysis.flags && analysis.flags.length > 0 && (
        <div className="mb-3">
          <p className={`text-xs font-medium mb-1 ${config.color}`}>Flags:</p>
          <div className="space-y-1">
            {analysis.flags.map((flag, i) => (
              <div key={i} className="flex items-center gap-1.5">
                <AlertTriangle className={`w-3 h-3 flex-shrink-0 ${config.iconColor}`} />
                <span className="text-xs text-gray-700">{flag}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recommendations */}
      {analysis.recommendations && analysis.recommendations.length > 0 && (
        <div>
          <p className={`text-xs font-medium mb-1 ${config.color}`}>Recommendations:</p>
          <div className="space-y-1">
            {analysis.recommendations.map((rec, i) => (
              <div key={i} className="flex items-center gap-1.5">
                <Info className="w-3 h-3 text-blue-500 flex-shrink-0" />
                <span className="text-xs text-gray-700">{rec}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
