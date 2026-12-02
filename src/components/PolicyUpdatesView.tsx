import React from 'react';
import { POLICY_UPDATES } from '../data/interviewQuestions';

export const PolicyUpdatesView: React.FC = () => {
  return (
    <section
      id="policy-updates"
      aria-labelledby="policy-updates-heading"
      className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8"
    >
      <div className="pb-5 border-b border-slate-200">
        <p className="text-xs font-medium text-amber-700 mb-1">
          구식 기출 오답 방지 · 최종 점검
        </p>
        <h2
          id="policy-updates-heading"
          className="text-xl font-bold text-slate-900"
        >
          옛날 기출문제 공부 시 반드시 최신화해야 할 4가지
        </h2>
        <p className="text-sm text-slate-600 mt-1">
          과거 기출 족보(제 12장 기출문제 등)를 그대로 외우면 감점될 수 있는 명칭과 제도를 최신 기준으로 정리했습니다.
        </p>
      </div>

      <div className="overflow-x-auto mt-5">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
              <th className="py-3 pr-4 w-44">개정 항목</th>
              <th className="py-3 pr-4 w-48">기존 (구식 표현)</th>
              <th className="py-3 pr-4 w-56">최신 기준 (권장 답변)</th>
              <th className="py-3">실전 면접 주의 포인트</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {POLICY_UPDATES.map((item) => (
              <tr key={item.id} className="align-top">
                <td className="py-4 pr-4 font-semibold text-slate-900">
                  {item.title}
                </td>
                <td className="py-4 pr-4 text-slate-500 line-through decoration-slate-300">
                  {item.before}
                </td>
                <td className="py-4 pr-4 font-semibold text-blue-700">
                  {item.after}
                </td>
                <td className="py-4 text-slate-700 leading-relaxed">
                  {item.detail}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
};
