'use client';

import { CheckCircle2, AlertCircle } from 'lucide-react';

interface MatchData {
  score: number;
  scoreDetails?: {
    overall: number;
    budgetCompatibility: number;
    lifestyleCompatibility: number;
    scheduleCompatibility: number;
    preferencesCompatibility: number;
    locationCompatibility: number;
    reasoning: string;
    highlights: string[];
    concerns: string[];
  };
}

interface Props {
  match: MatchData;
}

const getColor = (score: number) => {
  if (score >= 80) return { text: 'text-green-600', bg: 'bg-green-500' };
  if (score >= 60) return { text: 'text-amber-600', bg: 'bg-amber-500' };
  return { text: 'text-red-500', bg: 'bg-red-500' };
};

const getLabel = (score: number) => {
  if (score >= 85) return 'Excellent Match 🌟';
  if (score >= 70) return 'Good Match ✅';
  if (score >= 55) return 'Fair Match 🤝';
  return 'Low Compatibility ⚠️';
};

export default function CompatibilityScore({ match }: Props) {
  const details = match.scoreDetails;
  const score = details?.overall || match.score;
  const { text, bg } = getColor(score);

  if (!details) {
    return (
      <div className="text-center p-4">
        <div className={`text-4xl font-extrabold ${text}`}>{Math.round(score)}%</div>
        <div className="text-sm text-gray-500 mt-1">Compatibility</div>
      </div>
    );
  }

  const dimensions = [
    { label: 'Budget', value: details.budgetCompatibility },
    { label: 'Lifestyle', value: details.lifestyleCompatibility },
    { label: 'Schedule', value: details.scheduleCompatibility },
    { label: 'Preferences', value: details.preferencesCompatibility },
    { label: 'Location', value: details.locationCompatibility },
  ];

  return (
    <div className="space-y-4">
      {/* Overall Score */}
      <div className="text-center">
        <div className={`text-4xl font-extrabold ${text}`}>{Math.round(score)}%</div>
        <div className={`text-sm font-medium mt-0.5 ${text}`}>{getLabel(score)}</div>
      </div>

      {/* Progress bars */}
      <div className="space-y-2">
        {dimensions.map(({ label, value }) => {
          const { bg: dimBg, text: dimText } = getColor(value);
          return (
            <div key={label}>
              <div className="flex justify-between items-center mb-0.5">
                <span className="text-xs text-gray-600">{label}</span>
                <span className={`text-xs font-medium ${dimText}`}>{Math.round(value)}%</span>
              </div>
              <div className="h-1.5 bg-gray-200 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${dimBg}`}
                  style={{ width: `${value}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Reasoning */}
      {details.reasoning && (
        <p className="text-xs text-gray-500 leading-relaxed border-t pt-3">
          {details.reasoning}
        </p>
      )}

      {/* Highlights */}
      {details.highlights && details.highlights.length > 0 && (
        <div className="space-y-1">
          {details.highlights.slice(0, 3).map((h, i) => (
            <div key={i} className="flex items-start gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-green-500 flex-shrink-0 mt-0.5" />
              <span className="text-xs text-gray-700">{h}</span>
            </div>
          ))}
        </div>
      )}

      {/* Concerns */}
      {details.concerns && details.concerns.length > 0 && (
        <div className="space-y-1">
          {details.concerns.slice(0, 2).map((c, i) => (
            <div key={i} className="flex items-start gap-1.5">
              <AlertCircle className="w-3.5 h-3.5 text-amber-500 flex-shrink-0 mt-0.5" />
              <span className="text-xs text-gray-600">{c}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
